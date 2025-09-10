import { FastifyInstance } from 'fastify';

export default async function logoutRoute(fastify: FastifyInstance)
{
  fastify.get('/api/auth/logout', async (request, reply) =>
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

      //Delete actual cookie.
      reply.clearCookie('token', {path : '/',}).code(200).send({message: 'Logout Successful'});
    }
    catch (error)
    {
      fastify.log.error(error);
      return reply.code(500).send({message: 'Logout error', error});
    }
  });
}
