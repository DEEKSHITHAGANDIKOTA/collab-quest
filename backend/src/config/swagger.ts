export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Collab Quest – Skill Exchange & Mentorship API',
    version: '1.0.0',
    description:
      'MERN Skill Exchange API featuring bidirectional matching, atomic credit-wallet booking, conflict detection, Socket.IO real-time chat & shared notes, persistent reminder jobs, and gamified quests.',
  },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  paths: {
    '/health': { get: { summary: 'Health & DB status', tags: ['System'], responses: { '200': { description: 'OK' } } } },
    '/auth/register': { post: { summary: 'Register user with skills offered & wanted', tags: ['Auth'], responses: { '201': { description: 'Created' } } } },
    '/auth/login': { post: { summary: 'Login and issue JWT tokens', tags: ['Auth'], responses: { '200': { description: 'OK' } } } },
    '/matches': { get: { summary: 'Bidirectional skill matching feed', tags: ['Matching'], responses: { '200': { description: 'Matches' } } } },
    '/matches/leaderboard': { get: { summary: 'Community XP leaderboard', tags: ['Matching'], responses: { '200': { description: 'Leaderboard' } } } },
    '/sessions': {
      get: { summary: 'List user sessions', tags: ['Sessions'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } },
      post: { summary: 'Book session (atomic credit debit + conflict lock + reminders)', tags: ['Sessions'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Booked' } } },
    },
    '/sessions/{id}/ics': { get: { summary: 'Download .ics calendar invite', tags: ['Sessions'], responses: { '200': { description: 'Calendar file' } } } },
    '/chat/conversations': { get: { summary: 'List chat peers and latest messages', tags: ['Chat'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } } },
    '/quests': { get: { summary: 'Get weekly quests and current user progress', tags: ['Quests'], responses: { '200': { description: 'OK' } } } },
  },
};
