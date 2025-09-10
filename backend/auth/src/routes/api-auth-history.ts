import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';

interface DataAuthHistory
{
  firstPlayerId: string
  secondPlayerId: string
  winnerId: string
  loserId: string
  gameTime: string
}

interface ArrayDataAuthHistory
{
  MatchHistory: DataAuthHistory[];
}

interface ErrorDataAuthHistory
{
  message: string
}


export default async function apiAuthHistoryRoute(fastify: FastifyInstance)
{
  fastify.get<{Reply: ArrayDataAuthHistory | ErrorDataAuthHistory}>('/api/auth/history', async (request, reply) =>
  {
    try
    {
      //Check the cookie.
      const jwtPass = process.env.JWT_PASS;
      if (!jwtPass)
        throw new Error('JWT_PASS do not exists');
      const token = request.cookies.token;
      if (!token)
        return reply.code(401).send({message: 'Unauthorized: No token'});

      //Read cookie content and retrieve datas in database.
      const decodedToken = jwt.verify(token, jwtPass) as {id: string};
      const games = await fastify.db.all(
        'SELECT * FROM histories WHERE firstPlayerId = ? OR secondPlayerId = ? ORDER BY gameTime DESC LIMIT 10'
          , [decodedToken.id, decodedToken.id]);

      const matchHistory = { MatchHistory: games };
      return matchHistory as ArrayDataAuthHistory;
    }
    catch (error)
    {
      console.error(error);
      return reply.code(401).send({message: 'Catch called'});
    }
  });
}

