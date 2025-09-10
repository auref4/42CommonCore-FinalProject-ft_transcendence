const fastify = require('fastify')();
import { randomUUID } from "crypto";
import jwt from 'jsonwebtoken';
import cookie from '@fastify/cookie';

interface Final {
  userId1: string;
  userId2?: string;
  here1: boolean;
  here2: boolean;
  gameId: string;
  waiting?: Function[];
}

interface Tournament {
  id: string;
  userId: string[];
  waiting?: {resolve: Function}[];
  gameId1: string;
  gameId2: string;
  final?: Final;
}

const tournaments: Map<string, Tournament> = new Map();

function getIdFromJwt(request: any, reply: any): string {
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

function sendToPongId(id: string, userId1: string, userId2: string, tournamentId: string | undefined, gameType: string) {
    fetch('http://pong:3003/api/pong/pongid', {
        method: 'POST',
        headers: {'Content-Type': 'application/json',},
        body: JSON.stringify({
          id: id,
          userId1: userId1,
          userId2: userId2,
          tournamentId: tournamentId,
          gameType: gameType
        })
    });
}

function sendToPongFinalId(id: string, userId: string, tournamentId: string | undefined, gameType: string) {
    fetch('http://pong:3003/api/pong/pongFinalId', {
        method: 'POST',
        headers: {'Content-Type': 'application/json',},
        body: JSON.stringify({
          id: id,
          userId: userId,
          tournamentId: tournamentId,
          gameType: gameType
        })
    });
}

function checkIdInTournament(userId: string): boolean {
  for (const [key, value] of tournaments)
  {
    if (value.userId[0] === userId || value.userId[1] === userId ||
      value.userId[2] === userId || value.userId[3] === userId)
      return true;
  }
  return false;
}

async function CheckIdToMatchmaking(userId: string): Promise<boolean> {
    const rep = await fetch('http://matchmaking:3001/api/matchmaking/checkId', {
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

const start = async () => {
  fastify.register(cookie);
  fastify.get('/api/tournament/tournament', async (request: any, reply: any) => {
    try
    {

      const userId = getIdFromJwt(request, reply);

      if (checkIdInTournament(userId) || await CheckIdToMatchmaking(userId))
        return ({error: 'tu es deja en game ou en attente '});
      for (const [key, value] of tournaments)
      {
        if (value.final)
          continue;
        if(value.userId.length < 4)
        {
          value.userId.push(userId);
          if (value.userId.length === 4)
          {
            value.waiting?.forEach((entry, idx) => {
              const gId = idx <= 1 ? value.gameId1 : value.gameId2;
              if (idx <= 1)
                entry.resolve({id: gId, userId: [value.userId[0], value.userId[1]], tournament: [value.userId[0], value.userId[1], value.userId[2], value.userId[3]], tournamentId: key});
              else
                entry.resolve({id: gId, userId: [value.userId[3], value.userId[2]], tournament: [value.userId[0], value.userId[1], value.userId[2], value.userId[3]], tournamentId: key});
            });
            sendToPongId(value.gameId1, value.userId[0], value.userId[1], key, 'demi');
            sendToPongId(value.gameId2, value.userId[2], value.userId[3], key, 'demi');
            return ({id: value.gameId2, userId: [value.userId[3], value.userId[2]], tournament: [value.userId[0], value.userId[1], value.userId[2], value.userId[3]], tournamentId: key});
          }
          return new Promise((resolve) => {
            value.waiting?.push({resolve});
          })
        } 
      }
      let id = randomUUID();
      const tournament: Tournament = {id: id, userId: [], waiting: [], gameId1: randomUUID(), gameId2: randomUUID()};
      tournament.userId.push(userId);
      tournaments.set(id, tournament);

      return new Promise((resolve) => {
        tournaments.get(id)!.waiting?.push({resolve});
      })
    }
    catch(error)
    {
        return reply.code(401).send({message: error});
    }
  });

  fastify.post('/api/tournament/createFinale', async (request: any, reply: any) => {
    if (!request.body.tournamentId || !request.body.loser || !request.body.winner)
        return 
    const tournament = tournaments.get(request.body.tournamentId)
    
    if (!tournament)
      return

    const index = tournament.userId.indexOf(request.body.loser)
    if (index != -1)
      tournament.userId[index] = 'empty';

    if (!tournament.final)
      tournament.final = {gameId: randomUUID(), userId1: request.body.winner, here1: true, here2: true};
    else
      tournament.final.userId2 = request.body.winner;

    sendToPongFinalId(tournament.final.gameId, request.body.winner, tournament.id , 'final');
  });

  fastify.post('/api/tournament/final', async (request: any, reply: any) => {
    try
    {
      const userId = getIdFromJwt(request, reply);
      if (!request.body.tournamentId)
        return ({error: 'no id'});
      const tournament = tournaments.get(request.body.tournamentId);
      if (!tournament)
        return ({error: 'bad id'});

      if (!tournament.final)
        return ({error: 'la final n\'existe pas'})

      if (!tournament.final.waiting)
      {
        tournament.final.waiting = [];
      }

      if (tournament.final?.userId1 && tournament.final?.userId2)
      {
        tournament.final.waiting.forEach((resolveFn) => resolveFn());

        tournament.final.waiting = [];
        if (tournament.final?.userId1 === userId || tournament.final?.userId2 === userId)
          return ({id: tournament.final.gameId, userId: [tournament.final?.userId1, tournament.final?.userId2]});
        else
          return({error: 'tu es pas en finale', userId: [tournament.final?.userId1, tournament.final?.userId2]});
      }
    type FinalResult =
      | {id: string, userId: string[]}
      | {error: string, userId: string[]};

      return new Promise((resolve) => {
        tournament.final?.waiting?.push(() => {
        if (tournament.final?.userId1 === userId || tournament.final?.userId2 === userId)
          resolve ({id: tournament.final.gameId, userId: [tournament.final!.userId1, tournament.final!.userId2!]});
        else
          resolve({error: 'tu es pas en finale', userId: [tournament.final!.userId1, tournament.final!.userId2!]});
        });
      });
    }
    catch(error)
    {
      return reply.code(401).send({message: error});
    }
  });

  fastify.post('/api/tournament/checkId', async (request: any, reply: any) => {
    if (!request.body.userId)
      return({error: 'bas request'});
    if (checkIdInTournament(request.body.userId))
      return({error: 'user already in game'});
    return ({check: 'ok'});
  });

  fastify.post('/api/tournament/delete', async (request: any, reply: any) => {
    if (!request.body.tournamentId || !tournaments.has(request.body.tournamentId))
      return;
    tournaments.delete(request.body.tournamentId);
    return;
  });

  fastify.get('/api/tournament/clean', async (request: any, reply: any) => {
    try
    {
      const userId = getIdFromJwt(request, reply);
      for (const [key, value] of tournaments)
      {
        const index = value.userId.indexOf(userId);
        if (index != -1)
        {
          value.userId.splice(index, 1);
          if (value.waiting && value.waiting[index])
          {
            value.waiting[index].resolve({});
            value.waiting?.splice(index, 1);
          }
        }

        if (value.final)
        {
          if (value.final.userId1 === userId)
            value.final.here1 = false;
          if (value.final.userId2 === userId)
            value.final.here2 = false;
        }
      return ({ok: 'ok'});
      }
    }
    catch(error)
    {
      return reply.code(401).send({message: error});
    }
  });

  fastify.post('/api/tournament/checkPlayer', async (request: any, reply: any) => {
    if (!request.body.gameId || !request.body.tournamentId)
      return ({error: 'error'});
    const tournament = tournaments.get(request.body.tournamentId);
    if (!tournament)
      return ({error: 'error'})
    if (tournament.final?.here1 === false)
      return ({leaver: 'userID1'})
    if (tournament.final?.here2 === false)
      return ({leaver: 'userID2'})
    return ({ok: 'ok'})
  });

  try
  {
    await fastify.listen({ port: 3002, host: '0.0.0.0' });
    console.log(`Server is running on https://${process.env.HOSTNAME}:3002`);
  }
  catch (error)
  {
    console.error('Error starting server:', error);
    process.exit(1);
  }
};

start();