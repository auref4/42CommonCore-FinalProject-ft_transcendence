import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';
import * as argon2 from 'argon2';
import speakeasy from 'speakeasy';


interface LoginBody
{
  email: string
  password: string
  code2FA: string
};

export default async function loginRoute(fastify: FastifyInstance)
{
  fastify.post<{Body: LoginBody}>(`/api/auth/login`, async (request, reply) =>
  {
    try
    {
      const {email, password, code2FA} = request.body as LoginBody;

      //Security.
      if (!email || !password)
        return reply.code(409).send({message: 'Input do not exists'});
      if (email.length > 64 || password.length > 64)
        return reply.code(409).send({message : 'Error, max length : 64'});

      //Check if user exists.
      const user = await fastify.db.get('SELECT * FROM users WHERE email = ?', [email]);
      if (!user)
        return reply.code(401).send({message: 'Invalid credentials'});

      const saltKey = process.env.SALT_KEY;
      const passwordSalt = saltKey + password;
      if (!await argon2.verify(user.password, passwordSalt))
        return reply.code(401).send({message: 'Invalid credentials'});

      //Check if 2FA is enabled
      if (!user.isEnabled2FA && code2FA != '')
          return reply.code(401).send({message: '2FA code not requested'});
      else if (user.isEnabled2FA && code2FA === '')
        return reply.code(401).send({message: '2FA required'});
      else if (user.isEnabled2FA && code2FA != '')
      {
        //Verify if the 2FA code is valid
        const cleanCode2FA = code2FA.replace(/\s+/g, '').trim();
        const verify = speakeasy.totp.verify(
        {
          secret: user.secretKey2FA,
          encoding: 'base32',
          token: cleanCode2FA,
          window: 1
        });
        if (!verify)
          return reply.code(401).send({message: 'Invalid 2FA code'});
      }

      //Create cookie.
      const jwt_pass = process.env.JWT_PASS;
      if (!jwt_pass)
          throw new Error('JWT_PASS dot not exists');
      const token = jwt.sign({id: user.id}, jwt_pass, {expiresIn: '24h'});
      reply.setCookie('token', token,
      {
            httpOnly: true,
            secure: true,
            path: '/', //Allow token in all routes.
            maxAge: 7 * 24 * 60 * 60

      }).code(200).send({message: "Login successful", token: token});
      return;
    }
    catch(error)
    {
      fastify.log.error(error);
      return reply.code(500).send({error: 'Could not login user'});
    }
  });
}
