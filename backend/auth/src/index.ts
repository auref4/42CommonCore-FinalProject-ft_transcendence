import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import fastifyCookie from '@fastify/cookie';
import fastifyMultipart from '@fastify/multipart';
import webSocket from '@fastify/websocket';
import { Database } from 'sqlite';
import { openDb } from './db';
import connectionStatusRoute from './routes/api-connection-status';
import signupRoute from './routes/signup';
import loginRoute from './routes/login';
import logoutRoute from './routes/logout';
import profileFriendRoute from './routes/profile-friend';
import settingsAvatarRoute from './routes/settings-avatar';
import settingsUsernameRoute from './routes/settings-username';
import settingsEmailRoute from './routes/settings-email';
import settingsPasswordRoute from './routes/settings-password';
import settings2faRoute from './routes/settings-2FA';
import apiAuthTokenRoute from './routes/api-check-token';
import apiAuthUserRoute from './routes/api-auth-user';
import apiAuth2FA from './routes/api-auth-2FA';
import apiAuthFriendRoute from './routes/api-auth-friend';
import apiAuthHistoryRoute from './routes/api-auth-history';
import path from 'path';

declare module 'fastify'
{
  interface FastifyInstance
  {
    db: Database;
  }
}

async function main()
{
  const fastify = Fastify(); //Create a Fastify server thats listens HTTP requests and responds.
  const db = await openDb(); //Open database.

  fastify.decorate('db', db); //Add a db instance to Fastify and allows to access my database in plugins/routes.

  await fastify.register(fastifyCookie);
  await fastify.register(fastifyMultipart, //To receive files from frontend with multipart/form-data form.
  {
    limits: {fileSize: 2 * 1024 * 1024} //limit files 2MB max.
  });
  await fastify.register(fastifyStatic,   
  {
    root: path.join(__dirname, '../frontend'), //Allows to access frontend files from backend.
    prefix: '/',
  });
  await fastify.register(fastifyStatic,
  {
    root: path.join(__dirname, '../../data/avatar/'), //Allows to access avatar images from backend.
    prefix: '/avatar/',
    decorateReply: false //This line is necessary for 2 register fastifyStatic.
  });
  await fastify.register(webSocket); //To manage online/offline status.

  //Register routes.

  await fastify.register(connectionStatusRoute);

  await fastify.register(signupRoute);
  await fastify.register(loginRoute);
  await fastify.register(logoutRoute);
  await fastify.register(profileFriendRoute);
  await fastify.register(settingsAvatarRoute);
  await fastify.register(settingsUsernameRoute);
  await fastify.register(settingsEmailRoute);
  await fastify.register(settingsPasswordRoute);
  await fastify.register(settings2faRoute);

  await fastify.register(apiAuthTokenRoute); //To check token.
  await fastify.register(apiAuthUserRoute); //To retrieve the user username/email/avatar.
  await fastify.register(apiAuth2FA); //To retrieve 2FA informations.
  await fastify.register(apiAuthFriendRoute); //To retrieve user friendships.
  await fastify.register(apiAuthHistoryRoute);

  //Listening at the chosen port.
  fastify.listen({port: 3000, host: '0.0.0.0'}, (error, address) =>
  {
    if (error)
    {
      fastify.log.error(error);
      return;
    }
    else
      console.log(`Server listening at ${address}`)
  });
}

main();
