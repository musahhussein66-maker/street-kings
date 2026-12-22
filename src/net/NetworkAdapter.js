// Multiplayer seam.
//
// The match simulation consumes a per-player "intent" object ({mx,my,shoot,tackle,sprint}).
// Today the human intent comes from the local keyboard/touch controls and the opponent's
// from the AI. For online play, implement an adapter with the same shape that publishes the
// local intent and receives the remote intent (e.g. via Firebase Realtime Database / Firestore),
// then have MatchScene use it in place of `AIController` for the second Player.
//
//   class FirebaseMatchAdapter {
//     async createRoom() {}            // host creates /rooms/{id}
//     async joinRoom(id) {}
//     sendIntent(intent, tick) {}      // write local intent
//     onRemoteIntent(cb) {}            // subscribe to opponent intent
//     sendSnapshot(state) {}           // host-authoritative ball/player state
//     onSnapshot(cb) {}
//   }

export class LocalMatchAdapter {
  constructor(scene) { this.scene = scene; this.online = false; }
  sendIntent() { /* no-op offline */ }
  onRemoteIntent() { /* no-op offline */ }
}
