export function error404()
{
  const page = document.getElementById('page');
  if (page)
  {
    page.innerHTML = `
      <div class="flex-1 flex flex-col bg-zinc-900 items-center justify-center">
        <h1 class="text-white font-bold text-3xl">
          404 NOT FOUND :S
        </h1>
          <p id="homeButton" class="cursor-pointer text-white">Return Home</p>
      </div>`;

    const homeButton = document.getElementById('homeButton');
    if (homeButton)
    {
      homeButton.onclick = async () =>
      {
        history.pushState({}, "", "/");
        const module = await import('./main.js');
        module.main();
      };
    }
  }
}
