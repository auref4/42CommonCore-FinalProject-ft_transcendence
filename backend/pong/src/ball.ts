import type { foo } from './index.ts'
import Victor from "victor";

export interface Ball {
    pos: Victor;
    speed: number;
    direction: Victor;
    velocity: Victor;
}

function collisionPaddle(game: foo, newx: number, newy: number): number {
    if (newx > 9800)
    {
        const diffx = 9800 - game.ball.pos.x;
        const slope = game.ball.velocity.y / game.ball.velocity.x;
        const y = game.ball.pos.y + (slope * diffx);
        if (y <= (game.client[1].player.posy + game.client[1].player.height) && y >= (game.client[1].player.posy - game.client[1].player.height))
        {
            game.ball.pos.y = y;
            game.ball.pos.x = 9800;
            return 1;
        }
        return 0
    }
    else if (newx < 200)
    {
        const diffx = 200 - game.ball.pos.x;
        const slope = game.ball.velocity.y / game.ball.velocity.x;
        const y = game.ball.pos.y + (slope * diffx);
        if (y <= (game.client[0].player.posy + game.client[0].player.height) && y >= (game.client[0].player.posy - game.client[0].player.height))
        {
            game.ball.pos.y = y;
            game.ball.pos.x = 200;
            return 2;
        }
        return 0;
    }
    return 0;
}

export function movementBall(game:foo) {
    const newPosx = game.ball.pos.x + game.ball.velocity.x;
    const newPosy = game.ball.pos.y + game.ball.velocity.y;
    const collision: number = collisionPaddle(game, newPosx, newPosy);


    if (collision)
    {
        if (game.ball.speed < 500)
            game.ball.speed += 10;

        if (game.ball.velocity.x > 0)
            game.ball.direction.x = -1
        else
            game.ball.direction.x = 1

        if (collision === 1)
            game.ball.direction.y = ((game.ball.pos.y - game.client[1].player.posy) / (game.client[0].player.height * 1.5));
        else
            game.ball.direction.y = ((game.ball.pos.y - game.client[0].player.posy) / (game.client[0].player.height * 1.5));

        game.ball.direction.normalize();
        game.ball.velocity = game.ball.direction.clone().multiplyScalar(game.ball.speed);

        game.ball.pos.x += game.ball.velocity.x;
        game.ball.pos.y += game.ball.velocity.y;
    }
    else 
    {
        if (game.ball.pos.y < 0 || game.ball.pos.y > 10000)
            game.ball.velocity.y = -game.ball.velocity.y
        game.ball.pos.x += game.ball.velocity.x;
        game.ball.pos.y += game.ball.velocity.y;
    }
}