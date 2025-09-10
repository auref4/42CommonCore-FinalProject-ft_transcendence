import { ws } from './main.js';
import { main } from './main.js';

//Insert navigationBar HTML and manage all 'click' button event.
export function navigationBar(pageId: string)
{
  const page = document.getElementById(pageId);
  if (page)
  {
    page.innerHTML = `
      <div id="bar" class="flex justify-between text-white border-b-2 border-white items-center px-8 py-4 bg-zinc-900">
        <div id="leftButtons" class="flex gap-5">
          <p id="homeButton" class="cursor-pointer text-white">Home</p>
          <p id="playButton" class="cursor-pointer text-white">Play</p>
          <p id="profileButton" class="cursor-pointer text-white">Profile</p>
          <p id="settingsButton" class="cursor-pointer text-white">Settings</p>
        </div>
        <p id="logoutButton" class="cursor-pointer text-red-600">Log Out</p>
      </div>`;

    try
    {
      window.onpopstate = async () =>
      {
        main();
      };

      const homeButton = document.getElementById('homeButton');
      if (homeButton)
      {
        homeButton.onclick = async () =>
        {
          history.pushState({}, "", "/home");
          main();
        }
      }

      const playButton = document.getElementById('playButton');
      if (playButton)
      {
        playButton.onclick = async () =>
        {
          history.pushState({}, "", "/play");
          main();
        }
      }

      const profileButton = document.getElementById('profileButton');
      if (profileButton)
      {
        profileButton.onclick = async () =>
        {
          history.pushState({}, "", "/profile");
          main();
        }
      }

      const settingsButton = document.getElementById('settingsButton');
      if (settingsButton)
      {
        settingsButton.onclick = async () =>
        {
          history.pushState({}, "", "/settings");
          main();
        }
      }

      const logoutButton = document.getElementById('logoutButton');
      if (logoutButton)
      {
        logoutButton.onclick = async () =>
        {
          await fetch('/api/auth/logout',
          {
            method: 'GET',
            credentials: 'include'
          });
          if (ws)
            ws.close();
          history.pushState({}, '', '/');
          main();
        }
      }
    }
    catch (error)
    {
      console.error('error: ', error);
    }
  }
}
