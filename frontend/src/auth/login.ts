import { main } from './main.js';

interface ResponseBackend
{
  message: string
}

//Create form2FA
function createForm2FA(): void
{
  const form2FA = document.getElementById('form2FA');
  if (form2FA)
  {
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'input';
    input.placeholder = 'Your 2FA Code';
    input.className = "text-white font-bold text-3xl"
    input.required = true;
    form2FA.appendChild(input);
    const button = document.createElement('button');
    button.type = 'submit';
    button.textContent = 'Send';
    button.className = "rounded-lg bg-zinc-700 text-white text-center px-3 py-1";
    form2FA.appendChild(button);
  }
}

//Submit 2FA action and send it to login.
async function submitLogin(email: string, password: string, code2FA: string): Promise<ResponseBackend>
{
  try
  {
    const message = document.getElementById('message');

    //Send action to the backend.
    const response = await fetch('/api/auth/login',
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email, password, code2FA})
    });
    const result = await response.json() as ResponseBackend;

    if (message)
    {
      message.textContent = result.message;
      if (!response.ok)
        message.className = "text-red-600";  
      else
        message.className = "text-green-500";
    }

    return result;
  }
  catch (error)
  {
    console.error('Fetch error: ', error);
    return ({message: 'Catch called'});
  }
}

export async function login()
{
  const page = document.getElementById("page");
  if (page)
  {
    page.innerHTML = `
    <p id="signupButton" class="flex cursor-pointer text-white justify-end-safe bg-zinc-900 pr-8 pt-4">Sign Up</p>
    <form id="loginForm" class="flex-1 flex flex-col items-center bg-zinc-900 space-y-3 pt-[20%]">
      <h1 class="text-white font-bold text-3xl">Log in to Pong</h1>
      <input type="email" id="email" placeholder="Your email" required class="rounded-lg bg-zinc-700 text-white text-center w-1/4 py-1"/>
      <input type="password" id="password" placeholder="Your password" required class="rounded-lg bg-zinc-700 text-white text-center w-1/4 py-1"/>
      <button type="submit" class="rounded-lg bg-zinc-700 text-white text-center px-3 py-1">Log in</button>
      <div id="message" class="items-center"></div>
    </form>
    <form id="form2FA" class="flex-1 flex flex-col items-center bg-zinc-900 space-y-3">
    </form>`;

    window.onpopstate = () =>
    {
      main();
    };

    const signupButton = document.getElementById('signupButton');
    if (signupButton)
    {
      signupButton.onclick = async () =>
      {
        history.pushState({}, '', '/signup');
        main();
      };
    };

    const loginForm = document.getElementById('loginForm');
    if (loginForm)
    {
      loginForm.onsubmit = async (e) =>
      {
        e.preventDefault(); //Avoid to realoading page.

        const email = (document.getElementById('email') as HTMLInputElement).value;
        const password = (document.getElementById('password') as HTMLInputElement).value;
        const message = document.getElementById('message');
        if (!message)
          return console.error('Element do not exist');

        try
        {
          //Send form to backend.
          let result = await submitLogin(email, password, '');

          if (result && result.message === '2FA required')
          {
            message.className = "text-cyan-500";
            createForm2FA();
            const form2FA = document.getElementById('form2FA');
            if (form2FA)
            {
              form2FA.onsubmit = async (e) =>
              {
                e.preventDefault();
                const code2FA = (document.getElementById('input') as HTMLInputElement).value;
                result = await submitLogin(email, password, code2FA);
                if (result && message.classList.contains("text-green-500"))
                {
                  history.pushState({}, "", "/home");
                  main();
                }
              };
            }
          }
          if (result && message.classList.contains("text-green-500"))
          {
            history.pushState({}, "", '/home');
            main();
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
