import { FastifyInstance } from 'fastify';

interface settingsEmailBody
{
  currentEmail?: string
  newEmail?: string
};

function  checkEmail(email: string): boolean
{
  let nbAt = 0;
  let indexAt = 0;
  let indexDot = 0;

  for (let i = 0; i < email.length; i++)
  {
    if (i === 0 && (email[i] === '@' || email[i] === '.'))
      return false;
    if (email[i] === '@')
    {
      nbAt += 1;
      indexAt = i;
    }
    if (email[i] === '.')
      indexDot = i;
  }
  if (nbAt != 1)
    return false;
  if (indexAt > indexDot)
    return false;
  if (indexDot === email.length)
    return false;
  return true;
}

export default async function settingsEmailRoute(fastify: FastifyInstance)
{
  fastify.patch(`/api/auth/settings/email`, async (request, reply) =>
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

      const { currentEmail, newEmail } = request.body as settingsEmailBody;

      //Security.
      if (!currentEmail || !newEmail)
        return reply.code(409).send({message: 'Input do not exists'});
      if (currentEmail.length > 64 || newEmail.length > 64)
        return reply.code(409).send({message: 'Error, max length : 64'});
      if (checkEmail(newEmail) === false)
        return reply.code(409).send({message: 'This is not an email format'});

      //Update email.
      const user = await fastify.db.get('SELECT * FROM users WHERE email = ?', [newEmail]);
      if (user)
        return reply.code(401).send({message: 'This email is already taken'});
      const result = await fastify.db.run('UPDATE users SET email = ? WHERE email = ?', [newEmail, currentEmail]);
      if (result.changes === 0)
        return reply.code(401).send({message: 'Invaid current email'});
      return reply.code(200).send({message: 'Email updated'});
    }
    catch (error)
    {
      return reply.code(401).send({message: error});
    }
  });
}
