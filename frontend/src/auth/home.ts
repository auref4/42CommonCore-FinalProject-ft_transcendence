import { navigationBar } from "./navigationBar.js";


export function home()
{
  const page = document.getElementById('page');
  if (page)
  {
    navigationBar('page');
    page.insertAdjacentHTML('beforeend', `
    <div class="flex-1 flex flex-col justify-center items-center text-6xl text-white bg-zinc-900">
      <h1>WELCOME TO PONG</h1>
      <p class="text-3xl">AUFERRAN - PHABIBIS - SFAUGERE</p>
    </div>`);
  }
}
