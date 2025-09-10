import { main } from './main.js';

interface ResponseBackend
{
  message: string
}

export function signup()
{
  const page = document.getElementById('page');
  if (page)
  {
    page.innerHTML = `
    <p id="loginButton" class="flex cursor-pointer text-white justify-end-safe bg-zinc-900 pr-8 pt-4">Log in</p>
    <form id="signupForm" class="flex-1 flex flex-col items-center bg-zinc-900 space-y-3 pt-[20%]">
      <h1 class="text-white font-bold text-3xl">Sign up to Pong</h1>
      <input type="text" id="username" placeholder="Your username" required class="rounded-lg bg-zinc-700 text-white text-center w-1/4 py-1"/>
      <input type="email" id="email" placeholder="Your email" required class="rounded-lg bg-zinc-700 text-white text-center w-1/4 py-1"/>
      <input type="password" id ="password" placeholder="Your password" required class="rounded-lg bg-zinc-700 text-white text-center w-1/4 py-1"/>
      <button type="submit" class="rounded-lg bg-zinc-700 text-white text-center px-3 py-1">Sign Up</button>
      <div id="message"></div>
    </form>`;

    window.onpopstate = () =>
    {
      main();
    };

    const loginButton = document.getElementById('loginButton');
    if (loginButton)
    {
      loginButton.onclick = async () =>
      {
        history.pushState({}, '', '/login');
        main();
      }
    };


    const signupForm = document.getElementById('signupForm');
    if (signupForm)
    {
      signupForm.onsubmit = async (e) =>
      {
        e.preventDefault(); //Avoid page reloading.
        const username = (document.getElementById('username') as HTMLInputElement).value;
        const email = (document.getElementById('email') as HTMLInputElement).value;
        const password = (document.getElementById('password') as HTMLInputElement).value;
        const message = document.getElementById('message');
        if (!message)
          return console.error('message do not exist');

        try
        {
          //Send form to backend.
          const response = await fetch('/api/auth/signup',
          {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({username, email, password})
          });
          const result = await response.json() as ResponseBackend;

          message.textContent = result.message;
          if (!response.ok)
            message.className = "text-red-600";
          else
          {
            message.className = "text-green-500";
            history.pushState({}, "", '/login');
            const module = await import('./main.js');
            module.main();
          }
        }
        catch (error)
        {
          message.textContent = 'Fetch error';
          message.className = "text-red-600";
          console.error('Fetch error: ', error);
        }
      };
    }
  }
}
