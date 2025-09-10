import { randomUUID } from "crypto";
import jwt from 'jsonwebtoken';
import cookie from '@fastify/cookie';
const fastify = require('fastify')();

interface Game {
  id: string;
  twoPlayer: boolean;
  userId1: string;
  userId2?: string;
  waiting: {resolve: Function} | null;
  playLaunch: boolean;
}

function getIdFromJwt(request: any, reply: any): string {
  try
  {
    const jwtPass = process.env.JWT_PASS;
    if (!jwtPass)
      throw new Error('JWT_PASS do not exists');
    
    const token = request.cookies.token;
    if (!token)
      {
        return reply.code(401).send({message: 'Unauthorized: No token'});
      }
      const decodedToken = jwt.verify(token, jwtPass) as {id: string};
      return decodedToken.id;
  }
  catch (error)
  {
      console.error(error);
      return reply.code(401).send({message: 'Catch called'});
  }
}

function sendToPongId(gameId: string, userId1: string, userId2: string) {
    fetch('http://pong:3003/api/pong/pongid', {
        method: 'POST',
        headers: {'Content-Type': 'application/json',},
        body: JSON.stringify({id: gameId, userId1: userId1, userId2: userId2})
    });
}

function checkIdInGame(id: string): boolean {
  for (const [key, value] of games)
  {
    if (value.userId1 === id || (value.userId2 && value.userId2 === id))
      return true;
  }
  return false;
}

async function CheckIdToTournament(userId: string): Promise<boolean> {
    const rep = await fetch('http://tournament:3002/api/tournament/checkId', {
        method: 'POST',
        headers: {'Content-Type': 'application/json',},
        body: JSON.stringify({userId: userId})
    });

    if (!rep.ok)
        throw new Error('error');
    const message = await rep.json();
    if (message.check === 'ok')
      return false;
    return true;
}

const games: Map<string, Game> = new Map<string, Game>();

const start = async () => {
  fastify.register(cookie);
  fastify.get('/api/matchmaking/matchmaking', async (request: any, reply: any) => {
    try
    {
      const userId = getIdFromJwt(request, reply);
      if (checkIdInGame(userId) || await CheckIdToTournament(userId))
        return ({error: 'user already in matchmaking'});
      for (const [key, value] of games)
      {
        if (value.twoPlayer === false)
        {
          value.twoPlayer = true;
          value.userId2 = userId;
          value.waiting?.resolve({id: value.id, userId: [value.userId1, value.userId2]});
          sendToPongId(value.id, value.userId1, value.userId2);
          return {id: value.id, userId: [value.userId1, value.userId2]};
        }
      }

      let id = randomUUID();
      const game: Game = {id: id, twoPlayer: false, userId1: userId, playLaunch: false, waiting: null};
      games.set(id, game);

      return new  Promise((resolve) => {
        games.get(id)!.waiting = {resolve};
      })   
    }
    catch(error)
    {
        return reply.code(401).send({message: error});
    }
  });

  fastify.post('/api/matchmaking/delete', async (request: any, reply: any) => {
    if (!request.body.id || !games.has(request.body.id))
      return;
    games.delete(request.body.id);
    return;
  });

  fastify.post('/api/matchmaking/checkId', async (request: any, reply: any) => {
    if (!request.body.userId)
      return({error: 'bas request'});
    if (checkIdInGame(request.body.userId))
      return({error: 'user already in game'});
    return ({check: 'ok'});
  });

  fastify.get('/api/matchmaking/clean', async (request: any, reply: any) => {
    try
    {
      const userId = getIdFromJwt(request, reply);
      for (const [key, value] of games)
      {
        if (value.userId1 === userId || value.userId2 === userId)
        {
          value.playLaunch = true;
          if (value.waiting !== null)
            value.waiting.resolve({});
          games.delete(key);
        }
      }
      return ({ok: 'ok'});
    }
    catch(error)
    {
      return reply.code(401).send({message: error});
    }
  });

  try
  {
    await fastify.listen({ port: 3001, host: '0.0.0.0' }); 
    console.log(`Server is running on https://${process.env.HOSTNAME}:3001`);
  }
  catch (error)
  {
    console.error('Error starting server:', error);
    process.exit(1);
  }
}

start();
