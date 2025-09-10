import Fastify from 'fastify';
import type { Player } from './player'
import webSocket from '@fastify/websocket';
import { WebSocket } from 'ws';
import { closeSocket, listenMessage, sendCloseGameToMatchmaking } from './communication';
import { startGame, setupPlayer, endGame } from './game';
import type { Ball } from './ball';
import { setupBall } from './game';
import jwt from 'jsonwebtoken';
import { parse } from 'cookie';
import { Websocket } from 'websocket-ts';
import { Database } from 'sqlite';
import { openDb } from './db';

export interface client {
    socket: WebSocket;
    player: Player;
    id: string;
}

export interface foo {
    client: client[];
    ball: Ball;
    playerReady: boolean;
    fastify: any;
    userId1: string;
    userId2?: string;
    user1: boolean;
    user2: boolean;
    stopGame: boolean;
    alreadyLaunch: boolean;
    gameId: string;
    tournementId: string;
    gameType: string;
    timeout?: NodeJS.Timeout;
    winner?: string;
    loser?: string;
    leaver: boolean;
}

const games: Map<string, foo> = new Map();

function getIdFromJwt(request: any): string {
    const cookies = request.headers.cookie ? parse(request.headers.cookie) : {};
    const token = cookies['token'];

    const jwtPass = process.env.JWT_PASS;
    if (!jwtPass)
        throw new Error('JWT_PASS do not exists');
    if (!token)
        throw new Error('Error: token');
    const userId = jwt.verify(token, jwtPass) as {id: string};
    return userId.id;
}

function setUserTrue(id: string, game: foo) {
    if (game.userId1 === id)
    {
        game.user1 = true;
        return
    }
    game.user2 = true;
}

function userIsHere(id: string, game: foo): boolean {
    if ((game.userId1 === id && game.user1) || (game.userId2 === id && game.user2))
        return true;
    return false;
}

declare module 'fastify'
{
  interface FastifyInstance
  {
    db: Database;
  }
}

async function start() {
    const fastify = Fastify({
        logger: true
    });

    const db = await openDb(); //Open database.
    fastify.decorate('db', db); //Add a db instance to Fastify and allows to access my database in plugins/routes.

    fastify.post('/api/pong/pongid', async (request: any, reply: any) => {
        if (!request.body.id || !request.body.userId1 || !request.body.userId2)
            return;
        const gameId: string = request.body.id;
        const userId1: string = request.body.userId1;
        const userId2: string = request.body.userId2;
        const tournamentId: string = request.body.tournamentId ?? 'empty' ;
        const gameType: string = request.body.gameType ?? 'empty';
        if (!games.has(gameId))
        {
            let ball: Ball = setupBall();
            games.set(gameId, {
                client: [],
                playerReady: false,
                fastify: fastify,
                ball: ball,
                userId1: userId1,
                userId2: userId2,
                stopGame: false,
                alreadyLaunch: false,
                gameId: gameId,
                user1: false,
                user2: false,
                tournementId: tournamentId,
                gameType: gameType,
                winner: 'empty',
                loser: 'empty',
                leaver: false,
            });
            
        }
    });

    fastify.post('/api/pong/pongFinalId', async (request: any, reply: any) => {
        if (!request.body.id || !request.body.userId)
            return;
        const gameId: string = request.body.id;
        const userId: string = request.body.userId;
        const tournamentId: string = request.body.tournamentId ?? 'empty' ;
        const gameType: string = request.body.gameType ?? 'empty';
        if (!games.has(gameId))
        {
            let ball: Ball = setupBall();
            games.set(gameId, {
                client: [],
                playerReady: false,
                fastify: fastify,
                ball: ball,
                userId1: userId,
                stopGame: false,
                alreadyLaunch: false,
                gameId: gameId,
                user1: false,
                user2: false,
                tournementId: tournamentId,
                gameType: gameType,
                winner: 'empty',
                loser: 'empty',
                leaver: false,
            });
        }
        else
        {
            const game = games.get(gameId)!;
            game.userId2 = userId;
        }
    });

    fastify.register(webSocket);
    fastify.register(async function (fastify) {
        fastify.get("/api/pong/pong/:id", { websocket: true }, (socket, request) => {
            const {id} = request.params as {id: string};
            try
            {
                const userId = getIdFromJwt(request);
                if (!games.has(id))
                {
                    socket.send(JSON.stringify({type: 'getout'}));
                    socket.close(1000, 'Fermeture normale');
                    return;
                }
                const game = games.get(id)!;
                if (game.userId1 != userId && game.userId2 != userId)
                {
                    socket.send(JSON.stringify({type: 'getout'}));
                    socket.close(1000, 'Fermeture normale');
                    return ;
                }
                if (userIsHere(userId, game))
                {
                    socket.send(JSON.stringify({type: 'getout'}));
                    socket.close(1000, 'Fermeture normale');
                    return;
                }
                setUserTrue(userId, game);
                const player = setupPlayer(game.client.length);
                game.client.push({socket: socket, player: player, id: userId});

                const check = setInterval(async () => {
                    if (game.client.length === 2)
                        clearInterval(check);
                    if (game.gameType === 'final')
                    {
                        const rep = await fetch('http://tournament:3002/api/tournament/checkPlayer', {
                            method: 'Post',
                            headers: {'Content-Type': 'application/json',},
                            body: JSON.stringify({gameId: game.gameId, tournamentId: game.tournementId})
                        });
                        if (!rep.ok)
                            throw new Error('error');
                        const message = await rep.json();
                        if (message.leaver)
                        {
                            if (message.leaver === 'userId2')
                            {
                                game.winner = game.userId1;
                                game.loser = game.userId2;
                            }
                            else
                            {
                                game.winner = game.userId2;
                                game.loser = game.userId1;
                            }
                            endGame(game);
                            games.delete(game.gameId);
                            socket.close();
                        }
                    }
                    if (game.leaver === true)
                    {
                        if (game.userId1 === userId)
                        {
                            game.winner = game.userId1;
                            game.loser = game.userId2;
                        }
                        else
                        {
                            game.winner = game.userId2;
                            game.loser = game.userId1;
                        }
                        endGame(game);
                        games.delete(game.gameId);
                        socket.close();
                }
                }, 1);

                if(game.client.length === 2)
                {
                    game.playerReady = true;
                    listenMessage(game.client[0].socket, game.client[0].player);
                    listenMessage(game.client[1].socket, game.client[1].player);
                    game.client[0].socket.send(JSON.stringify({type: 'username', username: [game.client[0].id, game.client[1].id]}));
                    game.client[1].socket.send(JSON.stringify({type: 'username', username: [game.client[0].id, game.client[1].id]}));
                }

                closeSocket(game, socket);
                if (game.alreadyLaunch === false)
                {
                    game.alreadyLaunch = true;
                    const loop = setInterval(() => {
                        if (game.playerReady === true)
                        {
                            startGame(game);
                        }
                        if (game.stopGame === true)
                        {
                            clearInterval(loop);
                            games.delete(id);
                        }
                    }, 1000/60);
                }   
            }
            catch (error)
            {
                console.error('error', error);
                const game = games.get(id);
                if (game)
                    game.leaver = true;
                socket.send(JSON.stringify({type: 'getout'}));
            }
            
        })
    })

    //start server
    try {
        await fastify.listen({port: 3003, host: "0.0.0.0"});
    } catch (error)
    {
        fastify.log.error(error);
        process.exit(1);
    }
}

start();

