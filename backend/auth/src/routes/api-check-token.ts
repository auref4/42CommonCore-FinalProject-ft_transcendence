import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';

interface checkToken
{
  access: boolean
}

export default async function apiAuthTokenRoute(fastify: FastifyInstance)
{
  fastify.get<{Reply: checkToken}>('/api/auth/token', async (request, reply) =>
  {
    try
    {
      const jwtPass = process.env.JWT_PASS;
      if (!jwtPass)
        throw new Error('JWT_PASS do not exists');
      const token = request.cookies.token;
      if (!token)
        return reply.code(401).send({access: false});
      const decodedToken = jwt.verify(token, jwtPass) as {id: string};

      //Check if id exists in database.
      const user = await fastify.db.get('SELECT * FROM users WHERE id = ?', [decodedToken.id]);
      if (!user)
      {
        reply.clearCookie('token', {path : '/',});
        return reply.code(401).send({access: false});
      }
      return reply.code(200).send({access: true});
    }
    catch (error)
    {
      return reply.code(401).send({access: false});
    }
  });
}
