import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';

interface DataAuth2FA
{
  userId: string
  isEnabled: boolean
}

interface ErrorDataAuth2FA
{
  message: string
}

export default async function apiAuth2FA(fastify: FastifyInstance)
{
  fastify.get<{Reply: DataAuth2FA | ErrorDataAuth2FA}>('/api/auth/2FA', async (request, reply) =>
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
      const decodedToken = jwt.verify(token, jwtPass) as {id: string};

      //Select user 2FA informations and return its.
      const userData2FA = await fastify.db.get('SELECT id, isEnabled2FA FROM users WHERE id = ?', [decodedToken.id]);
      if (!userData2FA)
        return reply.code(401).send({message: 'Database error'});
      return reply.code(200).send({userId: userData2FA.id, isEnabled: userData2FA.isEnabled2FA});
    }
    catch (error)
    {
      console.error(error);
      return reply.code(401).send({message: 'Catch called'});
    }
  });
}

