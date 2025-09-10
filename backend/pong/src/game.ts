import { FastifyInstance } from 'fastify';
import { movementPlayer, type Player } from './player';
import { listenMessage, sendMessageAll, createPosPlayer, createPosBall, sendCloseGameToMatchmaking } from './communication';
import { WebSocket } from 'ws';
import type { Ball } from './ball';
import { movementBall } from './ball'
import fastify from 'fastify';
import { exit } from 'process';
import type { foo } from './index.ts';
import Victor from "victor";

export async function endGame(game: foo) {
    if (game.client[0])
        game.client[0].socket.send(JSON.stringify({type: 'endgame', winner: game.winner, you: game.client[0].id === game.winner ? true : false}));
    if (game.client[1])
        game.client[1].socket.send(JSON.stringify({type: 'endgame', winner: game.winner, you: game.client[1].id === game.winner ? true : false}));

    game.stopGame = true;
    sendCloseGameToMatchmaking(game)

    //save le resultat dans la db
    try
    {
      if (game.winner === 'empty' && game.loser === 'empty')
        return;
      //Put date and hour in string.
      const date = new Date();
      const parisDate = new Date(date.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' }));
      const year = String(parisDate.getFullYear());
      const month = String(parisDate.getMonth() + 1).padStart(2, '0');
      const day = String(parisDate.getDate()).padStart(2, '0');
      const hours = String(parisDate.getHours()).padStart(2, '0');
      const minutes = String(parisDate.getMinutes()).padStart(2, '0');

      let dateHour = year + '-' + month + '-' + day + ' | ' + hours + ':' + minutes;

      //Push win/lose in users database.
      await game.fastify.db.run('UPDATE users SET win = win + 1 WHERE id = ?', [game.winner]);
      await game.fastify.db.run('UPDATE users SET lose = lose + 1 WHERE id = ?', [game.loser]);

      //Push datas in histories database.
      await game.fastify.db.run(
        'INSERT INTO histories (firstPlayerId, secondPlayerId, winnerId, loserId, gameTime) VALUES (?, ?, ?, ?, ?)',
          [game.userId1, game.userId2, game.winner, game.loser, dateHour]);
    }
    catch (error)
    {
      console.log(error);
    }
}

export function goal(game: foo) {
    if(game.ball.pos.x < 0)
        game.client[1].player.score++;
    else
        game.client[0].player.score++;
    if (game.client[0].player.score === 5 || game.client[1].player.score === 5)
    {
        if (game.client[0].player.score === 5)
        {
            game.winner = game.client[0].id;
            game.loser = game.client[1].id;
        }
        else
        {
            game.winner = game.client[1].id;
            game.loser = game.client[0].id;
        }
        endGame(game);
    }
    else
    {
        sendMessageAll(JSON.stringify({type: 'score', player1: game.client[0].player.score, player2: game.client[1].player.score}),
            game.client[0].socket, game.client[1].socket)
        if (game.ball.pos.x < 0)
            game.ball.direction = new Victor(-1, (Math.random() * 2)- 1);
        else
            game.ball.direction = new Victor(1,(Math.random() * 2)- 1);
        game.ball.speed = 50;
        game.ball.velocity = game.ball.direction.clone().multiplyScalar(game.ball.speed);
        game.ball.pos.x = 5000;
        game.ball.pos.y = 5000;
    }
} 

export function setupBall(): Ball {
    const startingSpeed = 50;
    const ball: Ball = {pos: new Victor(5000, 5000), speed: startingSpeed, direction: new Victor(1, 0), velocity: new Victor(startingSpeed, 0)};
    return ball;
}

export function setupPlayer(iterator: number): Player {
    let player: Player;
    if (iterator === 0)
        player = {posx: 200, posy: 5000, nb: iterator, score: 0, up: 0, down: 0, height: 1000};
    else
        player = {posx: 9800, posy: 5000, nb: iterator, score: 0, up: 0, down: 0, height: 1000};
    return player;
}

function loopGame(game: foo) {
    movementBall(game);
    movementPlayer(game);
    sendMessageAll(createPosPlayer(game), game.client[0].socket, game.client[1].socket);
    sendMessageAll(createPosBall(game), game.client[0].socket, game.client[1].socket);
    if (game.ball.pos.x < 0 || game.ball.pos.x > 10000)
        goal(game);
}


export function startGame(game: foo) {
    loopGame(game);
}
