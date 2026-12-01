// js/p2p-sync.js - Connects CRDT state, BroadcastChannel signaling & WebRTC peer handshake/sync
import { StarhubCrdtDoc } from "./p2p/crdt-doc.js";
import { emitRuntimeEvent, onRuntimeEvent } from "./p2p/runtime-bus.js";
import { joinBroadcastRoom } from "./p2p/signaling.js";
import { StarhubWebRtcPeer } from "./p2p/webrtc-peer.js";

function parseMessagePayload(raw) {
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return raw && typeof raw === "object" ? raw : null;
}

export function createSyncBridge({
  docId = "starhub-main-doc",
  roomId = "starhub-p2p-room",
  roomSecret = "",
  iceServers,
  iceTimeoutMs = 1500,
  polite = false
} = {}) {
  const doc = new StarhubCrdtDoc(docId);
  let peer = null;
  let hasLocalOffer = false;
  let hasRemoteDescription = false;
  let suppressCount = 0;
  let destroyed = false;
  const pendingCandidates = [];

  function runSuppressed(fn) {
    suppressCount += 1;
    try {
      return fn();
    } finally {
      suppressCount = Math.max(0, suppressCount - 1);
    }
  }

  async function flushPendingCandidates(targetPeer) {
    if (!targetPeer || !hasRemoteDescription || pendingCandidates.length === 0) return;
    const batch = pendingCandidates.splice(0, pendingCandidates.length);
    await targetPeer.addCandidates(batch);
  }

  function applyRemoteCrdtMessage(msg) {
    if (!msg || typeof msg !== "object") return false;
    if (msg.docId && msg.docId !== doc.docId) return false;

    if (msg.type === "crdt-snapshot" && msg.snapshot) {
      runSuppressed(() => {
        doc.applySnapshot(msg.snapshot);
      });
      return true;
    }

    if (msg.type === "crdt-update" && msg.key) {
      runSuppressed(() => {
        if (msg.deleted) {
          doc.delete(msg.key, msg.ts, msg.peerId);
        } else {
          doc.set(msg.key, msg.value, msg.ts, msg.peerId);
        }
      });
      return true;
    }

    return false;
  }

  async function handleSignalingMessage(rawMsg) {
    if (destroyed) return;
    const msg = parseMessagePayload(rawMsg);
    if (!msg) return;

    if (applyRemoteCrdtMessage(msg)) return;

    if (msg.type === "offer" && msg.sdp) {
      // Avoid glare InvalidStateError: if we already sent an offer and are impolite, ignore incoming offer
      if (peer && hasLocalOffer && !polite) {
        return;
      }
      if (peer && hasLocalOffer && polite) {
        peer.close();
        peer = null;
        hasLocalOffer = false;
        hasRemoteDescription = false;
      }

      const activePeer = peer || createPeer();
      hasLocalOffer = false;
      const answer = await activePeer.acceptOfferCreateAnswer(
        msg.sdp,
        Array.isArray(msg.candidates) ? msg.candidates : [],
        iceTimeoutMs
      );
      if (destroyed) return;

      hasRemoteDescription = true;
      await flushPendingCandidates(activePeer);

      room.send({
        type: "answer",
        docId: doc.docId,
        sdp: answer.sdp,
        candidates: answer.candidates
      });
      return;
    }

    if (msg.type === "answer" && msg.sdp && peer) {
      await peer.acceptAnswer(msg.sdp, Array.isArray(msg.candidates) ? msg.candidates : []);
      if (destroyed) return;
      hasRemoteDescription = true;
      hasLocalOffer = false;
      await flushPendingCandidates(peer);
      return;
    }

    if (msg.type === "ice-candidate" && msg.candidate) {
      if (!peer || !hasRemoteDescription) {
        pendingCandidates.push(msg.candidate);
        return;
      }
      await peer.addCandidates([msg.candidate]);
    }
  }

  const room = joinBroadcastRoom(
    roomId,
    (msg) => {
      if (destroyed) return;
      handleSignalingMessage(msg).catch((err) => {
        if (!destroyed) {
          emitRuntimeEvent("p2p:signaling-error", { error: err });
        }
      });
    },
    { peerId: doc.peerId, roomSecret }
  );

  const unsubscribeDoc = doc.onChange((change) => {
    if (destroyed || suppressCount > 0) return;
    const payload = {
      type: "crdt-update",
      docId: doc.docId,
      key: change.key,
      value: change.value,
      deleted: change.deleted,
      ts: change.ts,
      peerId: change.peerId
    };
    room.send(payload);
    peer?.sendJson(payload);
  });

  const unsubscribePeerMsg = onRuntimeEvent("webrtc:message", ({ data }) => {
    if (destroyed) return;
    const parsed = parseMessagePayload(data);
    applyRemoteCrdtMessage(parsed);
  });

  const unsubscribePeerOpen = onRuntimeEvent("webrtc:open", () => {
    if (destroyed) return;
    if (peer?.channel?.readyState === "open") {
      peer.sendJson({
        type: "crdt-snapshot",
        docId: doc.docId,
        snapshot: doc.exportSnapshot()
      });
    }
  });

  const unsubscribeCandidate = onRuntimeEvent("webrtc:candidate", ({ candidate }) => {
    if (destroyed || !candidate) return;
    room.send({
      type: "ice-candidate",
      docId: doc.docId,
      candidate
    });
  });

  function attachPeer(nextPeer) {
    if (destroyed) return;
    if (peer && peer !== nextPeer) {
      peer.close();
    }
    peer = nextPeer;
    hasLocalOffer = false;
    hasRemoteDescription = false;
    if (peer?.channel?.readyState === "open") {
      peer.sendJson({
        type: "crdt-snapshot",
        docId: doc.docId,
        snapshot: doc.exportSnapshot()
      });
    }
  }

  function createPeer() {
    if (destroyed) return null;
    if (peer && !peer.closed) {
      return peer;
    }
    const nextPeer = new StarhubWebRtcPeer({ iceServers });
    attachPeer(nextPeer);
    return nextPeer;
  }

  async function initiateOffer() {
    if (destroyed) return null;
    if (peer && hasLocalOffer && !peer.closed) {
      return { sdp: peer.pc.localDescription, candidates: [...peer.candidates] };
    }
    const activePeer = createPeer();
    hasLocalOffer = true;
    const offer = await activePeer.createOffer(iceTimeoutMs);
    if (destroyed) return null;

    room.send({
      type: "offer",
      docId: doc.docId,
      sdp: offer.sdp,
      candidates: offer.candidates
    });
    return offer;
  }

  function requestSync() {
    if (destroyed) return;
    const snapMsg = {
      type: "crdt-snapshot",
      docId: doc.docId,
      snapshot: doc.exportSnapshot()
    };
    room.send(snapMsg);
    peer?.sendJson(snapMsg);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    pendingCandidates.length = 0;
    unsubscribeDoc();
    unsubscribePeerMsg();
    unsubscribePeerOpen();
    unsubscribeCandidate();
    peer?.close();
    peer = null;
    room.close();
  }

  return {
    doc,
    createPeer,
    attachPeer,
    initiateOffer,
    requestSync,
    destroy
  };
}
