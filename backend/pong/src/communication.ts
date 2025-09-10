import type { Player } from './player';
import { movementDown, movementUp } from './player';
import { WebSocket } from 'ws';
import type { Ball } from './ball';
import { exit } from 'process';
import { Server } from 'http';
import type { client, foo } from './index.ts'
import { endGame } from './game';
import { getDefaultHighWaterMark } from 'stream';


export function createPosPlayer(game: foo): string {
    const allMessage: {posx: number, posy: number, height: number}[] = [];
    allMessage.push({posx: game.client[0].player.posx /10000, posy: game.client[0].player.posy/10000, height: game.client[0].player.height/10000});
    allMessage.push({posx: game.client[1].player.posx /10000, posy: game.client[1].player.posy/10000, height: game.client[1].player.height/10000});
    const json: string = JSON.stringify({type: "posplayer", pos: allMessage});
    return json;
}

export function sendCloseGameToMatchmaking(game: foo) {
    if (game.gameType === 'empty')
    {
        fetch('http://matchmaking:3001/api/matchmaking/delete', {
            method: 'Post',
            headers: {'Content-Type': 'application/json',},
            body: JSON.stringify({id: game.gameId})
        });
    }
    else if (game.gameType === 'demi')
    {
        fetch('http://tournament:3002/api/tournament/createFinale', {
            method: 'Post',
            headers: {'Content-Type': 'application/json',},
            body: JSON.stringify({gameId: game.gameId, tournamentId: game.tournementId, winner: game.winner, loser: game.loser})
        });

    }
    else
    {
        fetch('http://tournament:3002/api/tournament/delete', {
            method: 'Post',
            headers: {'Content-Type': 'application/json',},
            body: JSON.stringify({tournamentId: game.tournementId})
        });
    }
}

export function createPosBall(game: foo): string {
    
    const json: string = JSON.stringify({type: "posball", posx: game.ball.pos.x / 10000, posy: game.ball.pos.y / 10000});
    return json;
}

export function sendMessageAll(json: string, socket1: any, socket2: any) {
    socket1.send(json);
    socket2.send(json);
}

export function closeSocket(game: foo, socket: any, ) {
    socket.on("close", (code: number, reason: Buffer) => {
        console.log("Closing websocket, code: ", code, " reason: ", reason.toString());
        if (game.stopGame === false)
        {
            game.client.forEach((value: client) => {
                if (value.socket != socket)
                    {
                        value.player.score = 5;
                    }
            });
          if (game.client[0].player.score === 5)
            {
                game.winner = game.client[0] ? game.client[0].id : 'empty';
                game.loser = game.client[1] ? game.client[1].id : 'empty';
            }
            else
            {
                game.winner = game.client[1] ? game.client[1].id : 'empty';
                game.loser = game.client[0] ? game.client[0].id : 'empty';
            }
            if (game.playerReady === true)
            {
                endGame(game);
            }
        }
    })
}

export function listenMessage(socket: WebSocket, player: Player) {
    socket.on('message', (message: string) => {
        let jsonMessage: any;
        try
        {
            jsonMessage = JSON.parse(message);
        }
        catch (error)
        {
            console.error('error ', error);
            return;
        }
        if (jsonMessage.type === 'keydown')
        {
            movementDown(player, jsonMessage);
        }
        if (jsonMessage.type === 'keyup')
        {
            movementUp(player, jsonMessage);
        }
        if (jsonMessage.type === 'press_button')
        {
            socket.close(1000, 'Fermeture normale');
        }
    })
}
