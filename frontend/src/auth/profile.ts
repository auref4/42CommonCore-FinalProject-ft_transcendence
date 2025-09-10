import { navigationBar } from "./navigationBar.js";


interface DataAuthUser
{
  id: string
  username: string
  email: string
  avatar: string
  win: number
  lose: number
}

interface ErrorDataAuthUser
{
  message: string
}

interface Friend
{
  id: string
  username: string
  status: string
}

interface DataAuthHistory
{
  firstPlayerId: string
  secondPlayerId: string
  winnerId: string
  loserId: string
  gameTime: string
}

interface ArrayDataAuthHistory
{
  MatchHistory: DataAuthHistory[];
}

interface ErrorDataAuthHistory
{
  message: string
}

interface DataAuthFriend
{
  friendNames: Friend[];
}

interface ErrorDataHistory
{
  message: string
}
interface ErrorDataAuthFriend
{
  message: string
}

interface ResponseBackend
{
  message: string
}

//Get DataAuthUser from apiAuthUser.
async function getDataAuthUser(id: string): Promise<DataAuthUser | ErrorDataAuthUser>
{
  try
  {
    let response;

    if (!id)
      response = await fetch('/api/auth/user');
    else
      response = await fetch(`/api/auth/user?idRequest=${encodeURIComponent(id)}`);

    const data = await response.json() as DataAuthUser | ErrorDataAuthUser;
    return data;
  }
  catch (error)
  {
    console.error('Error fetch', error);
    const fetchError: ErrorDataAuthUser = {message: String(error)};
    return fetchError;
  }
}

//Get DataAuthHistory from apiAuthHistory.
async function getDataAuthHistory(): Promise<ArrayDataAuthHistory | ErrorDataAuthHistory>
{
  try
  {
    const response = await fetch('/api/auth/history');

    const data = await response.json() as ArrayDataAuthHistory | ErrorDataAuthHistory;
    return data;
  }
  catch (error)
  {
    console.error('Error fetch', error);
    const fetchError: ErrorDataAuthHistory = {message: String(error)};
    return fetchError;
  }
}

//Get DataAuthFriend from apiAuthFriend.
async function getDataAuthFriend(): Promise<DataAuthFriend | ErrorDataAuthFriend>
{
  try
  {
    const response = await fetch('/api/auth/friend');
    const data = await response.json() as DataAuthFriend | ErrorDataAuthFriend;
    return data;
  }
  catch (error)
  {
    console.error('Error fetch', error);
    const fetchError: ErrorDataAuthFriend = {message: String(error)};
    return fetchError;
  }
}

async function addDeleteFriend(nameFriend: string, action: string)
{
  const message = document.getElementById('message');
  if (!message)
    return console.error('Message do not exists');

  try
  {
    //Send formFriend to the backend.
    const response = await fetch('api/auth/profile/friend',
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({nameFriend, action}),
    });

    const result = await response.json() as ResponseBackend;

    message.textContent = result.message;
    if (!response.ok)
      message.className = "text-red-600";
    else
      message.className = "text-green-500";
  }
  catch (error)
  {
    message.textContent = 'Fetch error';
    message.className = "text-red-600";
    console.error('Fetch error: ', error);
  }
}

export async function profile()
{
  const page = document.getElementById('page');
  if (page)
  {
    navigationBar('page'); //To display and manage buttons bar.
    page.insertAdjacentHTML('beforeend', `
    <div class="flex bg-zinc-900 p-4 space-x-6">
        <img id="avatarDisplay" src="" alt="avatar" width="200" height="200">
        <div class="flex flex-col items-center bg-zinc-900 space-y-3">
          <p><span class="usernameDisplay" class="text-white font-bold text-3xl"></span></p>
          <p class="text-green-500">
            <span class="winDisplay" class="text-white"></span> W
          </p>
          <p class="text-red-600">
            <span class="loseDisplay" class="text-white"></span> L
          </p>
        </div>
    </div>
    <div class="flex flex-col bg-zinc-900 space-y-4 p-3">
      <div class="flex-1 flex flex-col overflow-y-auto">
        <h3 class="text-white font-bold text-3xl">Macth History</h3>
        <div id="histories" class="text-white border-2 border-white px-4 py-4">
        </div>
      </div>
      <div class="flex flex-col bg-zinc-900 border-2 border-white p-3">
        <div class="flex flex-row items-center space-x-3 overflow-y-auto">
          <h3 class="text-white">Friends List</h3>
          <form id="friendForm" class="flex items-center bg-zinc-900 space-x-3">
            <input type="text" id="nameFriend" class="rounded-lg bg-zinc-700 text-white text-center py-1" placeholder="Name friend" required>
            <button class="rounded-lg bg-zinc-700 text-white text-center px-3 py-1" type="submit">Add</button>
            <div id="message"></div>
          </form>
        </div>
        <div id="friendships" class="bg-zinc-900 flex flex-col overflow-y-auto text-white">
        </div>
      </div>
    </div>`);

    //Call api/auh/user API and init username/avatar/win/lose in HTML.
    const dataAuthUser = await getDataAuthUser('') as DataAuthUser | ErrorDataAuthUser;
    if ('message' in dataAuthUser)
    {
      const message = document.getElementById('message');
      if (!message)
        return console.error('message do not exist');
      message.className = "text-red-600";
      message.textContent = dataAuthUser.message;
      return;
    }

    document.querySelectorAll('.usernameDisplay')?.forEach(username => //'?' Helps to avoid if.
    {
      username.textContent = dataAuthUser.username;
      username.className = "text-white font-bold text-3xl";
    });

    const avatarDisplay = (document.getElementById('avatarDisplay') as HTMLImageElement);
    if (avatarDisplay)
      avatarDisplay.src = dataAuthUser.avatar;

    const winDisplay = document.querySelector<HTMLSpanElement>(".winDisplay");
    const loseDisplay = document.querySelector<HTMLSpanElement>(".loseDisplay");
    if (winDisplay)
      winDisplay.textContent = dataAuthUser.win.toString();
    if (loseDisplay)
      loseDisplay.textContent = dataAuthUser.lose.toString();

    //Call /api/auth/history to retrieve match history and init its in HTML.
    const dataAuthHistory = await getDataAuthHistory() as ArrayDataAuthHistory | ErrorDataAuthHistory;
    if ('message' in dataAuthHistory)
    {
      const message = document.getElementById('message');
      if (!message)
        return console.error('message do not exist');
      message.className = "text-red-600";
      message.textContent = dataAuthHistory.message;
      return;
    }

    //Init histories in HTML and add all match history.
    if (dataAuthHistory.MatchHistory)
    {
      const historiesDiv = document.getElementById('histories');
      if (!historiesDiv)
        return console.error('histories in HTML do not exists');
      historiesDiv.innerHTML = '';
      for (const game of dataAuthHistory.MatchHistory)
      {
        const p = document.createElement('p');
        let opponent : string;
        let winLose : string;
        if (game.winnerId === dataAuthUser.id)
        {
          winLose = 'Win';
          opponent = game.loserId;
        }
        else
        {
          winLose = 'Lose';
          opponent = game.winnerId;
        }
        const dataAuthOpponent = await getDataAuthUser(opponent) as DataAuthUser | ErrorDataAuthUser;
        if ('message' in dataAuthOpponent)
        {
          const message = document.getElementById('message');
          if (!message)
            return console.error('message do not exist');
          message.className = "text-red-600";
          message.textContent = dataAuthOpponent.message;
          return;
        }
        if (dataAuthOpponent)
          opponent = dataAuthOpponent.username;
        p.textContent = game.gameTime + ' vs ' + opponent + ' - ' + winLose;
        historiesDiv.appendChild(p);
      }
    }

    //Call /api/auth/user to retrieve friendships and init its in HTML.
    const dataAuthFriend = await getDataAuthFriend() as DataAuthFriend | ErrorDataAuthFriend;
    if ('message' in dataAuthFriend)
    {
      const message = document.getElementById('message');
      if (!message)
        return console.error('message do not exist');
      message.className = "text-red-600";
      message.textContent = dataAuthFriend.message;
      return;
    }

    //Init friendships in HTML and add online/offline status and delete button.
    if (dataAuthFriend.friendNames)
    {
      const friendshipsDiv = document.getElementById('friendships');
      if (!friendshipsDiv)
        return console.error('friendships in HTML do not exists');
      friendshipsDiv.innerHTML = '';
      dataAuthFriend.friendNames.forEach(friend =>
      {
        const p = document.createElement('p'); //Create <p></p> element.
        p.className = "text-white font-bold";
        const status = document.createElement('span'); //Create span element for status indicator.
        status.textContent = 'o'
        status.className = "font-bold";
        if (friend.status === 'online')
          status.classList.add("text-green-500");
        else
          status.classList.add("text-red-600");
        p.appendChild(status); //Add status indicator in <p></p>
        p.appendChild(document.createTextNode('   ' + friend.username + '   '));
        const deleteButton = document.createElement('button'); //Create delete button.
        deleteButton.textContent = 'X';
        deleteButton.className = "font-bold text-red-600";
        deleteButton.dataset.friendName = friend.username; //Add friendName in dataset of deleteButton.
        p.appendChild(deleteButton); //Add delete button in <p></p>
        friendshipsDiv.appendChild(p); //Add <p></p> element in friendshipsDiv.
      });
    }

    //Manage add/delete friend.
    const friendForm = document.getElementById('friendForm');
    if (friendForm)
    {
      friendForm.onsubmit = async (e) =>
      {
        e.preventDefault(); //Avoid default page reloading (only 'submit').
        const nameFriend = (document.getElementById('nameFriend') as HTMLInputElement).value;
        if (!nameFriend)
          return console.error('nameFriend do not exists');
        await addDeleteFriend(nameFriend, 'add');
        const message = document.getElementById('message');
        if (message && message.classList.contains("text-green-500"))
          window.location.reload();
      }
    }
    const friendships = document.getElementById('friendships');
    if (friendships)
    {
      friendships.onclick = async (e) =>
      {
        const deleteButton = e.target as HTMLElement;
        if (!deleteButton)
          return console.error('deleteButton do not exists');
        if (deleteButton.tagName === 'BUTTON')
        {
          if (!deleteButton.dataset.friendName)
            return console.error('friendName do not exists');
          await addDeleteFriend(deleteButton.dataset.friendName, 'delete');
          const message = document.getElementById('message');
          if (message && message.style.color === 'green')
            window.location.reload();
        }
      }
    };
  }
}
