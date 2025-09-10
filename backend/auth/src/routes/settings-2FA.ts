import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

interface settings2faBody
{
  action: string
  code2FA: string
}

export default async function settings2faRoute(fastify: FastifyInstance)
{
  fastify.patch(`/api/auth/settings/2FA`, async (request, reply) =>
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

      const { action, code2FA } = request.body as settings2faBody;

      //Security.
      if (!action)
        return reply.code(409).send({message: 'Input do not exists'});
      if (action.length > 64)
        return reply.code(409).send({message: 'Error, max length : 64'});

      const userData2FA = await fastify.db.get('SELECT username, id, isEnabled2FA, secretKey2FA FROM users WHERE id = ?',
          [decodedToken.id]);
      if (!userData2FA)
        return reply.code(401).send({message: 'Database error'});

      //Enable/Disable 2FA.
      if (action === 'enable')
      {
        //Check if 2FA is already enabled;
        if (userData2FA.isEnabled2FA === true && userData2FA.secretKey2FA != null)
          return reply.code(401).send({message: '2FA is already enabled'});
 
        //Generate QRCode and return it to frontend.
        if (!code2FA)
        {
          //Generate secretKey2FA.
          const secretKey = speakeasy.generateSecret({name: `Pong (${userData2FA.username})`, length: 20});
          const otpAuthUrl = secretKey.otpauth_url!; //Create URL that can be understood by authenticator app.
          const qrCode = await QRCode.toDataURL(otpAuthUrl); //Create qrCode image containing the URL.

          //Push secretKey2FA in database but don't enable.
          await fastify.db.run('UPDATE users SET isEnabled2FA = ?, secretKey2FA = ? WHERE id = ?',
              [false, secretKey.base32, userData2FA.id]);
          return reply.code(401).send({message: 'Enter 2FA code to confirm', qrCode});
        }

        //Verify if the 2FA code is valid.
        const cleanCode2FA = code2FA.replace(/\s+/g, '').trim(); //Clean all spaces.
        const verify = speakeasy.totp.verify(
        {
          secret: userData2FA.secretKey2FA,
          encoding: 'base32',
          token: cleanCode2FA,
          window: 1
        });
        if (!verify)
          return reply.code(401).send({message: 'Invalid 2FA code'});

        //Enable 2FA in database.
        await fastify.db.run('UPDATE users SET isEnabled2FA = ? WHERE id = ?',
            [true, userData2FA.id]);
        return reply.code(200).send({message: '2FA enabled'});
      }
      else if (action === 'disable')
      {
        //Check if 2FA is already disabled;
        if (userData2FA.isEnabled2FA === false && userData2FA.secretKey2FA === null)
          return reply.code(401).send({message: '2FA is already disabled'});

        //Disabled 2FA.
        await fastify.db.run('UPDATE users SET isEnabled2FA = ?, secretKey2FA = ? WHERE id = ?',
            [false, null, userData2FA.id]);
        return reply.code(200).send({message: '2FA correctly disabled'});
      }
      else
        return reply.code(401).send({message: 'Incorrect action'});
    }
    catch (error)
    {
      console.error(error);
      return reply.code(401).send({message: 'Catch called'});
    }
  });
}

