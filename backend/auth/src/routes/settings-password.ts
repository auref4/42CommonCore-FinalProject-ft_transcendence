import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';
import * as argon2 from 'argon2';

interface settingsPasswordBody
{
  currentPassword?: string
  newPassword?: string
};

function islower(c: string): boolean
{
  if (c >= 'a' && c <= 'z')
    return true;
  return false;
}

function isupper(c: string): boolean
{
  if (c >= 'A' && c <= 'Z')
    return true;
  return false;
}

function isdigit(c: string): boolean
{
  if (c >= '0' && c <= '9')
    return true;
  return false;
}

function issign(c: string): boolean
{
  if ((c >= '!' && c <= '/') || (c >= ':' && c <= '@') || (c >= '[' && c <= '`') || (c >= '{' && c <= '~'))
    return true;
  return false;
}

function  passwordPolicy(password: string): boolean
{
  let i: number = 0;
  let lowercase: number = 0;
  let uppercase: number = 0;
  let digit: number = 0;
  let sign: number = 0;

  while (i < password.length)
  {
    if (islower(password[i]))
      lowercase += 1;
    if (isupper(password[i]))
      uppercase += 1;
    if (isdigit(password[i]))
      digit += 1;
    if (issign(password[i]))
      sign += 1;
    i++;
  }
  if (i < 6 || uppercase === 0 || lowercase === 0 || sign === 0)
    return false;
  return true;
}

export default async function settingsPasswordRoute(fastify: FastifyInstance)
{
  fastify.patch(`/api/auth/settings/password`, async (request, reply) =>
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

      const { currentPassword, newPassword } = request.body as settingsPasswordBody;

      //Security.
      if (!currentPassword || !newPassword)
        return reply.code(409).send({message: 'Input do not exists'});
      if (currentPassword.length > 64 || newPassword.length > 64)
        return reply.code(409).send({message: 'Error, max length : 64'});
      if (passwordPolicy(newPassword) === false)
        return reply.code(409)
          .send({message: "Password minimal length must be 6 and must contain at least 1 lowercase, 1 uppercase, 1 digit and 1 sign"});

      //Update password.
      const user = await fastify.db.get('SELECT password FROM users WHERE id = ?', [decodedToken.id]);
      if (!user)
        return reply.code(401).send({message: 'Error database get'});
      const saltKey = process.env.SALT_KEY;
      const currentPasswordSalt = saltKey + currentPassword;
      const matchCurrents = await argon2.verify(user.password, currentPasswordSalt);
      if (!matchCurrents)
        return reply.code(401).send({message: 'Password do not match with current'});
      const newPasswordSalt = saltKey + newPassword;
      const matchCurrentsNew = await argon2.verify(user.password, newPasswordSalt);
      if (matchCurrentsNew)
        return reply.code(401).send({message: 'New and current password are the same'});
      const newHashedPassword = await argon2.hash(newPasswordSalt, {type: argon2.argon2id});
      const result = await fastify.db.run('UPDATE users SET password = ? WHERE id = ?', [newHashedPassword, decodedToken.id]);
      if (result.changes === 0)
        return reply.code(401).send({message: 'Error database run'});
      return reply.code(200).send({message: 'Password updated'});
    }
    catch (error)
    {
      return reply.code(401).send({message: error});
    }
  });
}
