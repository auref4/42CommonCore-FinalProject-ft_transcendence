import { home } from './home.js';
import { login } from './login.js';
import { signup } from './signup.js';
import { cleanPlay, play, playLaunch } from './play.js';
import { profile } from './profile.js';
import { settings } from './settings.js';
import { error404 } from './error404.js';

interface checkToken
{
  access: boolean
}


const routes: Record<string, () => void> =
{
  '/home' : home,
  '/login': login,
  '/signup' : signup,
  '/play' : play,
  '/profile' : profile,
  '/settings' : settings,
  '/error404' : error404
};

export let ws: WebSocket | null = null; //WebSocket gloabal.

export async function main()
{
  const page = document.getElementById('page');
  if (page)
    page.innerHTML = "";


  //Check token.
  const response = await fetch('/api/auth/token',
  {
    method: 'GET',
    credentials: 'include'
  });
  const data = await response.json() as checkToken;
  
  cleanPlay();


  //Create new WebSocket if dot not exists.
  if (data.access === true)
  {
    if (!ws || ws.readyState === WebSocket.CLOSED)
      ws = new WebSocket(`wss://${window.location.host}/api/auth/connection/status`);
  }

  //Redirects to the correct path.
  const path = location.pathname;
  if (path != '/')
  {
    if (data.access === true)
    {
      if (path === '/login' || path === '/signup')
      {
        history.pushState({},'', '/home');
        routes['/home']?.();
      }
      else if (path === '/home' || path === '/play' || path === '/profile' || path === '/settings')
        routes[path]?.();
      else
        routes['/error404']?.();
    }
    else
    {
      if (path === '/login' || path === '/signup')
        routes[path]?.();
      else if (path === '/home' || path === '/play' || path === '/profile' || path === '/settings')
      {
        history.pushState({}, '', '/login');
        routes['/login']?.();
      }
      else
        routes['/error404']?.();
    }
  }
  else if (path === '/' && data.access === true)
  {
    history.pushState({}, '', '/home');
    main();
  }
  else if (path === '/' && data.access === false)
  {
    //main page.
    const page = document.getElementById('page');
    if (page)
    {
      page.innerHTML = `
        <div id="bar" class="flex justify-between text-white border-b-2 border-white items-center px-8 py-4 bg-zinc-900">
          <div id="leftButtons" class="flex gap-5">
            <p id="signupButton" class="cursor-pointer text-green">Sign Up</p>
          </div>
          <p id="loginButton" class="cursor-pointer text-green">Log in</p>
        </div>
        <div class="flex-1 flex flex-col justify-center items-center text-6xl text-white bg-zinc-900">
          <h1>WELCOME TO PONG</h1>
          <p class="text-3xl">AUFERRAN - PHABIBIS - SFAUGERE</p>
        </div>`;

      window.onpopstate = () =>
      {
        main();
      };
      const signupButton = document.getElementById('signupButton');
      if (signupButton)
      {
        signupButton.onclick = () =>
        {
          history.pushState({}, "", "/signup");
          main();
        }
      }
      const loginButton = document.getElementById('loginButton');
      if (loginButton)
      {
        loginButton.onclick = () =>
        {
          history.pushState({}, "", "/login");
          main();
        }
      }
    }
  }
}

main();
