import { FastifyInstance } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import * as argon2 from 'argon2';


interface SignupBody
{
  username: string
  email: string
  password: string
}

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

export default async function signupRoute(fastify: FastifyInstance)
{
  fastify.post<{Body: SignupBody}>(`/api/auth/signup`, async (request, reply) =>
  {
    try
    {
      const {username, email, password} = request.body as SignupBody;

      //Security.
      if (!username || !email || !password)
        return reply.code(409).send({message: 'Input do not exists'});
      if (username.length > 64 || email.length > 64 || password.length > 64)
        return reply.code(409).send({message: 'Error, max length : 64'});
      if (username.length < 3)
        return reply.code(409).send({message: 'Username minimal lenght must be 3'});
      if (checkEmail(email) === false)
        return reply.code(409).send({message: 'This is not an email format'});
      if (passwordPolicy(password) === false)
        return reply.code(409)
          .send({message: "Password minimal length must be 6 and must contain at least 1 lowercase, 1 uppercase, 1 digit and 1 sign"});

      //Check if user already exists.
      const user = await fastify.db.get('SELECT * FROM users WHERE username = ? or email = ?',
        [username, email]);
      if (user)
      {
        if (user.username === username)
          return reply.code(409).send({message: "This username already exists"});
        if (user.email === email)
          return reply.code(409).send({message: "This email already exists"});
      }

      const id = uuidv4(); //Create an unique id.
      const saltKey = process.env.SALT_KEY;
      const passwordSalt = saltKey + password;
      const password_hashed = await argon2.hash(passwordSalt, {type: argon2.argon2id}); //hashing password with argon2id algorithm.

      //Push to all data users in database.
      await fastify.db.run(
          `INSERT INTO users (
          id,
          username,
          email,
          password,
          avatar,
          isEnabled2FA,
          secretKey2FA,
          win,
          lose
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, username, email, password_hashed, '/avatar/default.png', false, null, 0, 0]);

      return reply.code(201).send({message: 'User created succesfully'});
    }
    catch(err)
    {
      fastify.log.error(err);
      return reply.code(500).send({error: 'Could not sign up user'});
    }
  });
}
