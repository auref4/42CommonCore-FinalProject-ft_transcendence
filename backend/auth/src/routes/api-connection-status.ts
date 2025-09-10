import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';

export const onlineUsers = new Map<string, any>(); //Stock userIds and websockets.

export default async function connectionStatusRoute(fastify: FastifyInstance)
{
  fastify.get('/api/auth/connection/status', {websocket: true}, (ws, request) =>
  {
    try
    {
      //Check the cookie.
      const jwtPass = process.env.JWT_PASS;
      if (!jwtPass)
        throw new Error('JWT_PASS do not exists');
      const token = request.cookies.token;
      if (!token)
        return ws.close();

      const decodedToken = jwt.verify(token, jwtPass);
      if (typeof decodedToken !== 'object' || decodedToken === null)
        return ws.close();

      //Push userId and socket in onlineUsers Map.
      onlineUsers.set(decodedToken.id, ws);

      //Delete userId Key/Value in onlineUsers Map when close is called.
      ws.on('close', () =>
      {
        onlineUsers.delete(decodedToken.id);
      });
    }
    catch (error)
    {
      console.error(error);
      ws.close();
    }
  });
}

