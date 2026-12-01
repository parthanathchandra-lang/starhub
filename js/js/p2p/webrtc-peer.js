// js/p2p/webrtc-peer.js - WebRTC peer connection & DataChannel wrapper with STUN & circuit hooks
import { emitRuntimeEvent, isCircuitOpen, recordFailure, recordSuccess } from "./runtime-bus.js";

const DEFAULT_ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" }
];

export class StarhubWebRtcPeer {
  constructor({ iceServers = DEFAULT_ICE_SERVERS, channelName = "starhub-data" } = {}) {
    if (typeof RTCPeerConnection === "undefined") {
      throw new Error("RTCPeerConnection is not supported in this environment");
    }
    if (isCircuitOpen("webrtc")) {
      throw new Error("WebRTC circuit is currently open");
    }
    this.pc = new RTCPeerConnection({ iceServers });
    this.channelName = channelName;
    this.channel = null;
    this.candidates = [];
    this.closed = false;
    this._bindEvents();
  }

  _bindEvents() {
    this.pc.onicecandidate = (event) => {
      if (!this.closed && event.candidate) {
        const serialized = event.candidate.toJSON();
        this.candidates.push(serialized);
        emitRuntimeEvent("webrtc:candidate", { candidate: serialized });
      }
    };

    this.pc.onconnectionstatechange = () => {
      if (this.closed) return;
      const state = this.pc.connectionState;
      emitRuntimeEvent("webrtc:connection-state", { state });
      if (state === "connected") {
        recordSuccess("webrtc");
      } else if (state === "failed" || state === "disconnected") {
        recordFailure("webrtc", `connectionState=${state}`);
      }
    };

    this.pc.ondatachannel = (event) => {
      if (!this.closed) {
        this._bindChannel(event.channel);
      }
    };
  }

  _bindChannel(channel) {
    this.channel = channel;
    channel.binaryType = "arraybuffer";
    channel.onopen = () => emitRuntimeEvent("webrtc:open", { label: channel.label });
    channel.onclose = () => emitRuntimeEvent("webrtc:close", { label: channel.label });
    channel.onerror = () => {
      recordFailure("webrtc", "datachannel-error");
      emitRuntimeEvent("webrtc:error", { label: channel.label });
    };
    channel.onmessage = (event) => {
      emitRuntimeEvent("webrtc:message", { label: channel.label, data: event.data });
    };
  }

  ensureChannel(label = this.channelName) {
    if (this.closed) throw new Error("Peer connection is closed");
    if (!this.channel) {
      const ch = this.pc.createDataChannel(label, { ordered: true });
      this._bindChannel(ch);
    }
    return this.channel;
  }

  async createOffer(iceTimeoutMs = 1500) {
    this.ensureChannel(this.channelName);
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    await this._waitIceGathering(iceTimeoutMs);
    return {
      sdp: this.pc.localDescription,
      candidates: [...this.candidates]
    };
  }

  async acceptOfferCreateAnswer(offerSdp, candidates = [], iceTimeoutMs = 1500) {
    if (this.closed) throw new Error("Peer connection is closed");
    await this.pc.setRemoteDescription(new RTCSessionDescription(offerSdp));
    await this.addCandidates(candidates);
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    await this._waitIceGathering(iceTimeoutMs);
    return {
      sdp: this.pc.localDescription,
      candidates: [...this.candidates]
    };
  }

  async acceptAnswer(answerSdp, candidates = []) {
    if (this.closed) throw new Error("Peer connection is closed");
    await this.pc.setRemoteDescription(new RTCSessionDescription(answerSdp));
    await this.addCandidates(candidates);
  }

  async addCandidates(candidates = []) {
    if (this.closed || !Array.isArray(candidates)) return;
    for (const candidate of candidates) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale or duplicate ICE candidates
      }
    }
  }

  sendJson(payload) {
    if (this.closed || !this.channel || this.channel.readyState !== "open") {
      return false;
    }
    this.channel.send(JSON.stringify(payload));
    return true;
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    try {
      this.channel?.close();
    } catch {}
    try {
      this.pc?.close();
    } catch {}
  }

  _waitIceGathering(timeoutMs) {
    if (this.pc.iceGatheringState === "complete") {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pc.removeEventListener("icegatheringstatechange", onChange);
        resolve();
      }, timeoutMs);

      const onChange = () => {
        if (this.pc.iceGatheringState === "complete") {
          clearTimeout(timer);
          this.pc.removeEventListener("icegatheringstatechange", onChange);
          resolve();
        }
      };

      this.pc.addEventListener("icegatheringstatechange", onChange);
    });
  }
}
