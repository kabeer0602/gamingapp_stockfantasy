import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { MarketService } from './services/market.service.js';
import { BattleService } from './services/battle.service.js';
import { BattleRepository } from './repositories/battle.repository.js';
import { ChatRepository } from './repositories/chat.repository.js';
import { CricketAuctionService } from './services/cricket/cricket-auction.service.js';

let io: SocketIOServer | null = null;

export function initSocketIO(httpServer: HttpServer) {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket: Socket) => {
    // 1. Join battle room
    socket.on('battle:join', (roomCode: string) => {
      socket.join(`battle:${roomCode}`);
    });

    socket.on('battle:leave', (roomCode: string) => {
      socket.leave(`battle:${roomCode}`);
    });

    // 2. Battle in-game chat
    socket.on('battle:send_chat', async (payload: {
      roomCode: string;
      senderId: number;
      message: string;
      senderName?: string;
      messageType?: string;
      message_type?: string;
      mediaUrl?: string;
      media_url?: string;
    }) => {
      try {
        const type = payload.messageType || payload.message_type || 'text';
        const media = payload.mediaUrl || payload.media_url || null;
        const msg = await ChatRepository.sendBattleRoomMessage(payload.senderId, payload.roomCode, payload.message || '', type, media);
        io?.to(`battle:${payload.roomCode}`).emit('battle:new_chat', {
          ...msg,
          sender_name: payload.senderName || 'Trader',
        });
      } catch (err) {
        console.error('Error sending battle room chat via socket:', err);
      }
    });

    // 3. Direct friend chat
    socket.on('chat:join_direct', (roomId: string) => {
      socket.join(`direct:${roomId}`);
    });

    socket.on('chat:send_direct', async (payload: {
      senderId: number;
      recipientId: number;
      message: string;
      senderName?: string;
      messageType?: string;
      message_type?: string;
      mediaUrl?: string;
      media_url?: string;
    }) => {
      try {
        const type = payload.messageType || payload.message_type || 'text';
        const media = payload.mediaUrl || payload.media_url || null;
        const msg = await ChatRepository.sendDirectMessage(payload.senderId, payload.recipientId, payload.message || '', type, media);
        const roomId = [payload.senderId, payload.recipientId].sort((a, b) => a - b).join('_');
        io?.to(`direct:${roomId}`).emit('chat:new_direct', {
          ...msg,
          sender_name: payload.senderName || 'Friend',
        });
      } catch (err) {
        console.error('Error sending direct chat via socket:', err);
      }
    });

    // 4. Cricket Auction Arena Rooms
    socket.on('cricket:join_tournament', (roomCode: string) => {
      socket.join(`cricket:tournament:${roomCode}`);
    });

    socket.on('cricket:leave_tournament', (roomCode: string) => {
      socket.leave(`cricket:tournament:${roomCode}`);
    });

    socket.on('cricket:customize_team', (data: { roomCode: string; participantId: number; kitId: string; logo: string; ground: string }) => {
      if (data?.roomCode) {
        io?.to(`cricket:tournament:${data.roomCode}`).emit('cricket:team_customized', data);
      }
    });
  });

  // Cricket Auction Timer Daemon (every 1 second)
  setInterval(async () => {
    try {
      await CricketAuctionService.processActiveAuctionTimers();
    } catch (err) {
      // Ignore background timer jitter
    }
  }, 1000);

  // Listen to MarketService live ticks and broadcast to all connected clients
  MarketService.onTick((assets) => {
    io?.emit('market:tick', assets);
  });

  // Periodic active battle evaluation daemon (every 3 seconds)
  setInterval(async () => {
    try {
      const activeBattles = await BattleRepository.listBattles({ status: 'ACTIVE', limit: 20 });
      for (const battle of activeBattles) {
        const liveState = await BattleService.getLiveBattleState(battle.id);
        io?.to(`battle:${battle.room_code}`).emit('battle:live_update', liveState);
      }
    } catch (err) {
      // Ignore background evaluation jitter
    }
  }, 3000);

  console.log('⚡ Socket.IO initialized with real-time Market, Battle, and Chat engines!');
  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}
