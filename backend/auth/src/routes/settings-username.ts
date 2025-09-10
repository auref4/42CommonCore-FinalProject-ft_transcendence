import { FastifyInstance } from 'fastify';

interface settingsUsernameBody
{
  currentUsername?: string
  newUsername?: string
};

export default async function settingsUsernameRoute(fastify: FastifyInstance)
{
  fastify.patch(`/api/auth/settings/username`, async (request, reply) =>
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

      const { currentUsername, newUsername } = request.body as settingsUsernameBody;

      //Security.
      if (!currentUsername || !newUsername)
        return reply.code(409).send({message: 'Input do not exists'});
      if (currentUsername.length > 64 || newUsername.length > 64)
        return reply.code(409).send({message: 'Error, max length : 64'});
      if (newUsername.length < 3)
        return reply.code(409).send({message: 'Username minimal lenght must be 3'});

      //Update username.
      const user = await fastify.db.get('SELECT * FROM users WHERE username = ?', [newUsername]);
      if (user)
        return reply.code(401).send({message: 'This username is already taken'});
      const result = await fastify.db.run('UPDATE users SET username = ? WHERE username = ?', [newUsername, currentUsername]);
      if (result.changes === 0)
        return reply.code(401).send({message: 'Error database'});
      return reply.code(200).send({message: 'Username updated'});
    }
    catch (error)
    {
      return reply.code(401).send({message: error});
    }
  });
}
