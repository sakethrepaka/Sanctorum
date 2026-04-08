import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const SIGNALING_SERVER = 'https://doc-production-fad9.up.railway.app';

const getUserId = () => {
  let id = localStorage.getItem('webrtc_user_id');
  if (!id) {
    id = Math.random().toString(36).substring(2, 15);
    localStorage.setItem('webrtc_user_id', id);
  }
  return id;
};

interface RemoteParticipant {
  socketId: string;
  stream: MediaStream | null;
}

interface UseWebRTCReturn {
  remoteParticipants: RemoteParticipant[];
  joinRoom: (roomId: string) => void;
  leaveRoom: () => void;
  isConnected: boolean;
  userId: string;
}

export function useWebRTC(localStream: MediaStream | null): UseWebRTCReturn {
  const [remoteParticipants, setRemoteParticipants] = useState<RemoteParticipant[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [userId] = useState(getUserId());
  
  const socketRef = useRef<Socket | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const roomIdRef = useRef<string | null>(null);

  const createPeerConnection = useCallback((targetSocketId: string, isInitiator: boolean) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    // Add local tracks
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        pc.addTrack(track, localStream);
      });
    }

    // Handle remote tracks
    pc.ontrack = (event) => {
      console.log(`Received track from ${targetSocketId}`);
      setRemoteParticipants((prev) => {
        const existing = prev.find((p) => p.socketId === targetSocketId);
        if (existing) {
          return prev.map((p) => 
            p.socketId === targetSocketId ? { ...p, stream: event.streams[0] } : p
          );
        }
        return [...prev, { socketId: targetSocketId, stream: event.streams[0] }];
      });
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit('ice-candidate', {
          target: targetSocketId,
          candidate: event.candidate,
        });
      }
    };

    // If we are the initiator, we create the offer
    if (isInitiator) {
      pc.onnegotiationneeded = async () => {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socketRef.current?.emit('offer', { target: targetSocketId, offer });
        } catch (err) {
          console.error('Negotiation error:', err);
        }
      };
    }

    peersRef.current.set(targetSocketId, pc);
    return pc;
  }, [localStream]);

  useEffect(() => {
    const socket = io(SIGNALING_SERVER);
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      if (roomIdRef.current) {
        socket.emit('join-room', { roomId: roomIdRef.current, userId });
      }
    });

    // Received list of all users currently in the room
    socket.on('all-users', (users: string[]) => {
      console.log('Existing users in room:', users);
      users.forEach((id) => {
        // We initiate calls to everyone already there
        createPeerConnection(id, true);
      });
    });

    // A new user joined - we wait for them to send an offer (or we can initiate)
    socket.on('user-joined', (socketId) => {
      console.log('New user joined:', socketId);
      // We don't need to do much here, the new user will receive 'all-users' 
      // and send us an offer.
    });

    socket.on('offer', async ({ sender, offer }) => {
      console.log('Received offer from:', sender);
      const pc = createPeerConnection(sender, false);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('answer', { target: sender, answer });
    });

    socket.on('answer', async ({ sender, answer }) => {
      console.log('Received answer from:', sender);
      const pc = peersRef.current.get(sender);
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    socket.on('ice-candidate', async ({ sender, candidate }) => {
      const pc = peersRef.current.get(sender);
      if (pc) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(console.error);
      }
    });

    socket.on('user-left', (socketId) => {
      console.log('User left:', socketId);
      const pc = peersRef.current.get(socketId);
      if (pc) {
        pc.close();
        peersRef.current.delete(socketId);
      }
      setRemoteParticipants((prev) => prev.filter((p) => p.socketId !== socketId));
    });

    return () => {
      socket.disconnect();
      peersRef.current.forEach((pc) => pc.close());
      peersRef.current.clear();
    };
  }, [createPeerConnection, userId]);

  const joinRoom = (roomId: string) => {
    if (socketRef.current) {
      roomIdRef.current = roomId;
      socketRef.current.emit('join-room', { roomId, userId });
    }
  };

  const leaveRoom = () => {
    if (socketRef.current && roomIdRef.current) {
      roomIdRef.current = null;
      socketRef.current.disconnect(); // Simpler for multi-user cleanup
      socketRef.current = io(SIGNALING_SERVER); // Reconnect for next time
      peersRef.current.forEach((pc) => pc.close());
      peersRef.current.clear();
      setRemoteParticipants([]);
    }
  };

  return {
    remoteParticipants,
    joinRoom,
    leaveRoom,
    isConnected,
    userId,
  };
}
