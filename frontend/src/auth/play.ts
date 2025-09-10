import { navigationBar } from "./navigationBar.js";
import { main } from './main.js';

export let playLaunch: boolean = false;
let socket: WebSocket | null = null;

interface DataAuthUser {
    id: string
    username: string
    email: string
    avatar: string
    win: number
    lose: number
}

interface ErrorDataAuthUser {
    message: string
}

interface tournamentPlayer {
    player1: string;
    player2: string;
    player3: string;
    player4: string;
    finaliste1?: string;
    finaliste2?: string;
}

async function getDataAuthUser(id: string): Promise<DataAuthUser | ErrorDataAuthUser> {
    try {
        let response;
        response = await fetch(`/api/auth/user?idRequest=${encodeURIComponent(id)}`);

        const data = await response.json() as DataAuthUser | ErrorDataAuthUser;
        return data;
    }
    catch (error) {
        console.error('Error fetch', error);
        const fetchError: ErrorDataAuthUser = { message: String(error) };
        return fetchError;
    }
}

async function getUsername(id: string): Promise<string> {
    const dataAuthOpponent = await getDataAuthUser(id) as DataAuthUser | ErrorDataAuthUser;
    if ('message' in dataAuthOpponent) {
        return dataAuthOpponent.message;
    }
    return dataAuthOpponent.username;
}

function listenKey(socket: any) {
    const down = (event: KeyboardEvent) => {
        event.preventDefault();
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown')
            socket.send(JSON.stringify({ type: 'keydown', 'key': event.key }));
    }
    const up = (event: KeyboardEvent) => {
        event.preventDefault();
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown')
            socket.send(JSON.stringify({ type: 'keyup', 'key': event.key }));
    }
    return { down, up };
}

interface pos{
    x: number;
    y: number;
}

interface player{
    pos: pos;
    height: number;
    score: number;
    username: string;
    id?: string;
}

async function draw(id: string, page: HTMLElement, userId?: string[]): Promise<boolean> {
    if (!userId)
        return false

    const players: player[] = [];
    players[0] = {score: 0, username: 'undefined', pos: {x: 0.2, y: 0.5}, height: 0.1};
    players[1] = {score: 0, username: 'undefined', pos: {x: 0.98, y: 0.5}, height: 0.1};
    let posBall: { posx: number, posy: number } = { posx: 500, posy: 500 };
    return new Promise((resolve) => {

        socket = new WebSocket(`wss://${window.location.host}/api/pong/pong/${id}`);

        const game = document.createElement('canvas');
        game.className = "w-[90%] h-[90%] block";
        let stopAnimate: boolean = false;
        page.appendChild(game);
        game.width = game.clientWidth;
        game.height = game.clientHeight;

        const ctx = game.getContext('2d')
        if (!ctx)
            return;

        socket.addEventListener("message", async message => {
            let jsonMessage;
            try {
                jsonMessage = JSON.parse(message.data);
            }
            catch (error) {
                console.error("error json ", error);
                return;
            }

            if (jsonMessage.type === 'username')
            {
                players[0].username = await getUsername(jsonMessage.username[0]);
                players[0].id = jsonMessage.username[0];
                players[1].username = await getUsername(jsonMessage.username[1]);
                players[1].id = jsonMessage.username[1];
            }

            if (jsonMessage.type === 'posplayer') {
                players[0].pos = {x: jsonMessage.pos[0].posx, y: jsonMessage.pos[0].posy};
                players[1].pos = {x: jsonMessage.pos[1].posx, y: jsonMessage.pos[1].posy};
            }

            if (jsonMessage.type === 'posball') {
                posBall.posx = jsonMessage.posx;
                posBall.posy = jsonMessage.posy;
            }

            if (jsonMessage.type === 'score') {
                players[0].score = jsonMessage.player1;
                players[1].score = jsonMessage.player2;
            }

            if (jsonMessage.type === 'getout') {
                stopAnimate = true;
                document.removeEventListener('keydown', handlerKey.down);
                document.removeEventListener('keyup', handlerKey.up);
                document.removeEventListener('resize', resize);
                document.removeEventListener('close', close);
                socket?.close();
                resolve(false);
            }

            if (jsonMessage.type === 'endgame') {
                game.remove();
                let paragraphe = document.createElement('p');
                const winner = await getUsername(jsonMessage.winner);
                // if (jsonMessage.winner === players[0].id)
                    paragraphe.textContent = `Winner: ${winner} !!!`;
                // else
                    // paragraphe.textContent = `Winner: ${players[1].username} !!!`;
                paragraphe.className = "text-white font-bold text-3xl";
                page.appendChild(paragraphe);

                let exit_button = document.createElement('button');
                exit_button.textContent = 'Continue';
                exit_button.className = "rounded-lg bg-zinc-700 text-white text-center px-3 py-1";
                page.appendChild(exit_button);
                exit_button.addEventListener('click', async (event: MouseEvent) => {
                    event.preventDefault();
                    stopAnimate = true;
                    document.removeEventListener('keydown', handlerKey.down);
                    document.removeEventListener('keyup', handlerKey.up);
                    document.removeEventListener('resize', resize);
                    document.removeEventListener('close', close);
                    socket?.close();
                    paragraphe.remove();
                    exit_button.remove();
                    if (jsonMessage.you === true)
                        resolve(true);
                    else
                        resolve(false);
                })
            }
        })

        const resize = () => {
            game.height = game.clientHeight;
            game.width = game.clientWidth;
        };
        window.addEventListener('resize', resize);

        const handlerKey = listenKey(socket);
        document.addEventListener('keydown', handlerKey.down);
        document.addEventListener('keyup', handlerKey.up);

        const animate = () => {

            ctx.clearRect(0, 0, game.width, game.height);
            if (stopAnimate === true)
                return;

            ctx.beginPath();


            players.forEach((player: player, index) => {
                if (index === 0)
                    ctx.rect(((player.pos.x) * (game.width) - 10), ((player.pos.y - player.height) * (game.height)), 10, (player.height * 2) * game.height);
                else
                    ctx.rect(((player.pos.x) * (game.width)), ((player.pos.y - player.height) * (game.height)), 10, (player.height * 2) * game.height);
            })
            ctx.fillStyle = "white";
            ctx.arc((posBall.posx) * (game.width), (posBall.posy) * (game.height), 10, 0, Math.PI * 2);
            ctx.fillText(`${players[0].username}: ` + players[0].score, (game.width / 100) + (game.width / 25), game.height / 80);
            ctx.fillText(`${players[1].username}: ` + players[1].score, game.width - (game.width / 20), game.height / 80);
            ctx.fill();
            requestAnimationFrame(animate);
        }
        animate();
    });
}

function createButton(name: string, div: HTMLElement): HTMLButtonElement {
    const button = document.createElement('button');
    button.className = "rounded-lg bg-zinc-700 text-white text-center px-3 py-1"
    button.textContent = name;
    if (div)
        div.appendChild(button);
    return button;
}

export async function cleanPlay() {
    await fetch('/api/tournament/clean', { method: 'GET' });
    await fetch('/api/matchmaking/clean', { method: 'GET' });
    if (socket) {
        socket.close();
        socket = null;
    }

}

function inGame(p: HTMLParagraphElement, div: HTMLElement) {
    p.textContent = 'youe account is already in game'
    const exit = createButton('exit', div)
    exit.addEventListener('click', async (event: MouseEvent) => {
        event.preventDefault();
        p.remove();
        exit.remove();
        window.location.reload();
    });
}

async function createBracket(div: HTMLElement, players: string[]): Promise<HTMLDivElement> {
    const bracket = document.createElement('div');
    bracket.className = "flex flex-row space-y-2 space-x-6";
    div.appendChild(bracket);

    const left = document.createElement('p');
    left.className = "text-white font-bold";
    const right = document.createElement('p');
    right.className = "text-white font-bold";
    bracket.appendChild(left);
    bracket.appendChild(right);

    left.textContent = `${await getUsername(players[0])} vs ${await getUsername(players[1])}`;
    right.textContent = `${await getUsername(players[2])} vs ${await getUsername(players[3])}`;
    return bracket;
}

async function createFinalBracket(div: HTMLElement, players: string[], finaliste: string[]): Promise<HTMLDivElement> {
    const bracket = document.createElement('div');
    bracket.className = "flex flex-col space-y-2 space-x-6";
    div.appendChild(bracket);

    const left = document.createElement('p');
    const right = document.createElement('p');
    const final = document.createElement('p');
    const bracketDiv = document.createElement('div');
    bracketDiv.className = "flex flex-row space-y-2 space-x-6";
    bracket.appendChild(bracketDiv);
    left.className = "text-white font-bold";
    right.className = "text-white font-bold";
    final.className = "flex flex-row text-white font-bold justify-center items-center";
    bracketDiv.appendChild(left);
    bracketDiv.appendChild(right);
    bracket.appendChild(final);
    left.textContent = `${await getUsername(players[0])} vs ${await getUsername(players[1])}`;
    right.textContent = `${await getUsername(players[2])} vs ${await getUsername(players[3])}`;
    final.textContent = `${await getUsername(finaliste[0])} vs ${await getUsername(finaliste[1])}`
    return bracket;
}

function tournament(ButtonTournament: HTMLButtonElement, button: HTMLButtonElement, div: HTMLElement) {
    ButtonTournament.onclick = async () => {
        button.remove();
        ButtonTournament.remove();
        try {
            const p = document.createElement("p");
            div.appendChild(p);
            p.textContent = 'waiting players';
            p.className = "text-white font-bold text-3xl";
            let rep = await fetch('/api/tournament/tournament', {
                method: 'GET',
            });
            if (!rep.ok)
                throw new Error('error');
            let message = await rep.json();
            const savePlayer = message.tournament;
            const saveTournamentId = message.tournamentId;
            p.textContent = '';
            if (message.error)
                inGame(p, div);
            const bracket = await createBracket(div, savePlayer);
            let verify = await draw(message.id, div, message.userId);
            if (verify === false) {
                bracket.remove();
                main();
            }
            bracket.remove();
            p.textContent = 'waiting players';
            p.className = "text-white font-bold text-3xl";
            rep = await fetch('/api/tournament/final', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', },
                body: JSON.stringify({ tournamentId: saveTournamentId })
            });
            if (!rep.ok) {
                throw new Error('error');
            }
            message = await rep.json();
            if (message.error) {
                main();
            }
            p.textContent = '';
            const bracketFinal = await createFinalBracket(div, savePlayer, message.userId);
            if (!message.error) {
                if (message.id) {
                    verify = await draw(message.id, div, message.userId);
                    bracketFinal.remove();
                    if (verify === false) {
                        main();
                    }
                }
            }
            window.location.reload();

        }
        catch {
            main();
        }
    };
}

function simpleGame(button: HTMLButtonElement, ButtonTournament: HTMLButtonElement, div: HTMLElement) {
    try {
    button.onclick = async (event: MouseEvent) => {
        event.preventDefault();
        button.remove();
        ButtonTournament.remove();
            const p = document.createElement("p");
            div.appendChild(p);
            p.textContent = 'waiting players';
            p.className = "text-white font-bold text-3xl";
            const rep = await fetch('/api/matchmaking/matchmaking', {
                method: 'GET',
            });
            if (!rep.ok) {
                throw new Error('error');
            }
            let message = await rep.json();
            p.remove();
            if (message.error)
                inGame(p, div);
            const verify = await draw(message.id, div, message.userId);
            main();
        }
    }
    catch {
        main();
    }
}

export function play() {
    const page = document.getElementById('page');
    if (page) {
        playLaunch = true;
        navigationBar('page');
        const div = document.createElement('div');
        div.className = "flex-1 flex flex-col bg-zinc-900 items-center justify-center space-y-6 overflow-hidden";
        page.appendChild(div);
        const button = createButton('1v1', div);
        const ButtonTournament = createButton('Tournament', div);
        tournament(ButtonTournament, button, div);
        simpleGame(button, ButtonTournament, div);

    }
}


