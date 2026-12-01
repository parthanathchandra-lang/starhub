// js/webrtc.js - WebRTC peer connection & data-channel manager with safe teardown
import { emitEvent, recordCircuitFailure, recordCircuitSuccess } from "./runtime-bus.js";

const DEFAULT_ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" }
];

export class StarhubPeer {
  constructor({ iceServers = DEFAULT_ICE_SERVERS, channelLabel = "starhub-p2p" } = {}) {
    if (typeof RTCPeerConnection === "undefined") {
      throw new Error("RTCPeerConnection is not supported in this browser");
    }
    this.pc = new RTCPeerConnection({ iceServers });
    this.channelLabel = channelLabel;
    this.channel = null;
    this.iceCandidates = [];
    this._bindEvents();
  }

  _bindEvents() {
    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.iceCandidates.push(event.candidate.toJSON());
        emitEvent("webrtc:ice", { candidate: event.candidate.toJSON() });
      }
    };

    this.pc.onconnectionstatechange = () => {
      const state = this.pc.connectionState;
      emitEvent("webrtc:state", { state });
      if (state === "connected") {
        recordCircuitSuccess("webrtc");
      } else if (state === "failed" || state === "disconnected") {
        recordCircuitFailure("webrtc", `connectionState=${state}`);
      }
    };

    this.pc.ondatachannel = (event) => {
      this._attachChannel(event.channel);
    };
  }

  _attachChannel(ch) {
    this.channel = ch;
    ch.binaryType = "arraybuffer";
    ch.onopen = () => emitEvent("webrtc:channel:open", { label: ch.label });
    ch.onclose = () => emitEvent("webrtc:channel:close", { label: ch.label });
    ch.onerror = () => {
      recordCircuitFailure("webrtc", "dataChannel error");
      emitEvent("webrtc:channel:error", { label: ch.label });
    };
    ch.onmessage = (event) => {
      emitEvent("webrtc:message", { label: ch.label, data: event.data });
    };
  }

  createChannel(label = this.channelLabel) {
    const ch = this.pc.createDataChannel(label, { ordered: true });
    this._attachChannel(ch);
    return ch;
  }

  async createOfferWithIce(timeoutMs = 1500) {
    if (!this.channel) {
      this.createChannel(this.channelLabel);
    }
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    await this._waitForIceGathering(timeoutMs);
    return {
      sdp: this.pc.localDescription,
      candidates: [...this.iceCandidates]
    };
  }

  async acceptOfferAndCreateAnswer(offerSdp, candidates = [], timeoutMs = 1500) {
    await this.pc.setRemoteDescription(new RTCSessionDescription(offerSdp));
    await this.addCandidates(candidates);
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    await this._waitForIceGathering(timeoutMs);
    return {
      sdp: this.pc.localDescription,
      candidates: [...this.iceCandidates]
    };
  }

  async acceptAnswer(answerSdp, candidates = []) {
    await this.pc.setRemoteDescription(new RTCSessionDescription(answerSdp));
    await this.addCandidates(candidates);
  }

  async addCandidates(candidates = []) {
    if (!Array.isArray(candidates)) return;
    for (const c of candidates) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // Ignore stale or duplicate ICE candidates
      }
    }
  }

  sendJson(obj) {
    if (!this.channel || this.channel.readyState !== "open") return false;
    this.channel.send(JSON.stringify(obj));
    return true;
  }

  close() {
    try {
      this.channel?.close();
      this.pc?.close();
    } catch {
      // Ignore close errors
    }
  }

  _waitForIceGathering(timeoutMs) {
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
