import { Websocket } from "websocket-ts";
import { foo } from ".";

export interface Player {
    posx: number;
    posy: number;
    down: number;
    up: number;
    score: number;
    nb: number;
    height: number;
}

export function movementDown(player: Player, jsonMessage: any) {
    if (jsonMessage.key === 'ArrowUp')
        player.up = -200;
    else
        player.down = 200;
}

export function movementUp(player: Player, jsonMessage: any) {
    if (jsonMessage.key === 'ArrowUp')
        player.up = 0;
    else
        player.down = 0;
}

export function movementPlayer(game: foo) {
    game.client.forEach((client) => {
        client.player.posy += client.player.up + client.player.down;
        if (client.player.posy < 0 + client.player.height)
            client.player.posy = 0 + client.player.height
        if (client.player.posy > 10000 - client.player.height)
            client.player.posy = 10000 - client.player.height;
    })
}