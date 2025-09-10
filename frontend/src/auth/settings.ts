import { navigationBar } from "./navigationBar.js";

interface DataAuthUser
{
  username: string
  email: string
  avatar: string
}

interface ErrorDataAuthUser
{
  message: string
}

interface ResponseBackend
{
  message: string
}

interface DataAuth2FA
{
  userId: string
  isEnabled: boolean
}

interface ErrorDataAuth2FA
{
  message: string
}

interface Settings2FA
{
  message: string
  qrCode: string
}

//Get DataAuthUser from apiAuthUser.
async function getDataAuthUser(): Promise<DataAuthUser | ErrorDataAuthUser>
{
  try
  {
    const response = await fetch('/api/auth/user');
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

//Get DataAuth2FA from apiAuth2FA.
async function getDataAuth2FA(): Promise<DataAuth2FA | ErrorDataAuth2FA>
{
  try
  {
    const response = await fetch('/api/auth/2FA');
    const data = await response.json() as DataAuth2FA | ErrorDataAuth2FA;
    return data;
  }
  catch (error)
  {
    console.error('Error fetch', error);
    const fetchError: ErrorDataAuth2FA = {message: String(error)};
    return fetchError;
  }
}

//Submit avatar and send it to settings-avatar backend.
async function submitAvatar(formData: FormData): Promise<void>
{
  const message = document.getElementById('message');
  if (!message)
    return console.error('message do not exist');

  try
  {
    //Send formData to the backend.
    const response = await fetch('/api/auth/settings/avatar',
    {
      method: 'PATCH',
      body: formData,
      credentials: 'include'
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

//Submit a form and send it to settings backend.
async function submitForm(type: 'username' | 'email' | 'password', currentValue: string, newValue: string): Promise<void>
{
  const message = document.getElementById('message');
  if (!message)
    return console.error('message do not exist');

  let routeToFetch: string = "";
  let bodyToSend: Record<string, string> = {}; //Record : Key-Value type string.

  if (type === 'username')
  {
    routeToFetch = "/api/auth/settings/username";
    bodyToSend = {currentUsername: currentValue, newUsername: newValue};
  }
  if (type === 'email')
  {
    routeToFetch = "/api/auth/settings/email";
    bodyToSend = {currentEmail: currentValue, newEmail: newValue};
  }
  if (type === 'password')
  {
    routeToFetch = "/api/auth/settings/password";
    bodyToSend = {currentPassword: currentValue, newPassword: newValue};
  }
  try
  {
    //Send form to the backend.
    const response = await fetch(routeToFetch,
    {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(bodyToSend),
      credentials: 'include' //To send the cookie.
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

//Submit 2FA action and send it to settings-2FA.
async function submit2FA(action: string, code2FA: string): Promise<Settings2FA | ResponseBackend>
{
  try
  {
    const message = document.getElementById('message');

    //Send action to the backend.
    const response = await fetch('/api/auth/settings/2FA',
    {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ action, code2FA  }),
      credentials: 'include'
    });
    const result = await response.json() as Settings2FA | ResponseBackend;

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

export async function settings()
{
  //HTML - Note: enctype="multipart/form-data" mandatory to send files. | accept="image/*" limit the selector to images.
  const page = document.getElementById("page");
  if (page)
  {
    navigationBar("page");
    page.insertAdjacentHTML('beforeend',`
      <div class="flex-1 flex flex-col bg-zinc-900 space-y-3 pl-3">
        <h1 class="text-white font-bold text-3xl"><span class="usernameDisplay"></span>'s settings</h1>
        <form id ="avatarForm" enctype="multipart/form-data" class="flex-1 flex flex-col bg-zinc-900 space-y-3">
          <p class="text-white font-bold text-3xl">Avatar :</p>
          <img id="avatarDisplay" src="" alt="avatar" width="200" height="200">
          <input type="file" name="avatar" accept="image/*" class="rounded-lg bg-zinc-700 text-white text-center w-1/4 py-1">
          <button type="submit" class="rounded-lg bg-zinc-700 text-white text-center px-3 py-1 w-1/4">Change</button>
        </form>
        <form id ="usernameForm" class="flex-1 flex flex-col bg-zinc-900 space-y-3">
          <p class="text-white font-bold text-3xl">Username : <span class="usernameDisplay"></span></p>
          <input type="text" id="newUsername" placeholder="New username" class="rounded-lg bg-zinc-700 text-white text-center py-1 w-1/4" required/>
          <button type="submit" class="rounded-lg bg-zinc-700 text-white text-center px-3 py-1 w-1/4">Change</button>
        </form>
        <form id="emailForm" class="flex-1 flex flex-col bg-zinc-900 space-y-3">
          <p class="text-white font-bold text-3xl">Email : <span class="emailDisplay"></span></p>
          <input type="email" id="currentEmail" placeholder="Current email" class="rounded-lg bg-zinc-700 text-white text-center py-1 w-1/4" required/>
          <input type="email" id="newEmail" placeholder="New email" class="rounded-lg bg-zinc-700 text-white text-center py-1 w-1/4" required/>
          <button type="submit" class="rounded-lg bg-zinc-700 text-white text-center px-3 py-1 w-1/4">Change</button>
        </form>
        <form id="passwordForm" class="flex-1 flex flex-col bg-zinc-900 space-y-3">
          <p class="text-white font-bold text-3xl">Change your password</p>
          <input type="password" id="currentPassword" placeholder="Current password" class="rounded-lg bg-zinc-700 text-white text-center py-1 w-1/4" required/>
          <input type="password" id="newPassword" placeholder="New password" class="rounded-lg bg-zinc-700 text-white text-center py-1 w-1/4" required/>
          <button type="submit" class="rounded-lg bg-zinc-700 text-white text-center px-3 py-1 w-1/4">Change</button>
        </form>
        <form id="form2FA" class="flex-1 flex flex-col bg-zinc-900 space-y-3 w-1/4">
        </form>
      </div>
      <div id="message" class="bg-zinc-900"></div>`);
    //Call api/auh/user API and init username/email/password/avatar in HTML.
    const dataAuthUser = await getDataAuthUser();
    if (dataAuthUser && 'message' in dataAuthUser)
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
    });
    document.querySelectorAll('.emailDisplay')?.forEach(email =>
    {
      email.textContent = dataAuthUser.email;
    });
    const avatarDisplay = (document.getElementById('avatarDisplay') as HTMLImageElement);
    if (avatarDisplay)
      avatarDisplay.src = dataAuthUser.avatar;

    //Update avatar/username/email/password.
    const avatarForm = document.getElementById('avatarForm');
    if (avatarForm)
    {
      avatarForm.onsubmit = async (e) =>
      {
        e.preventDefault(); //Avoid default page reloading.
        const form = e.target as HTMLFormElement; //Specify that the event is a form event.
        const formData = new FormData(form); //Constructs an object with form Key-Value to send to the backend.
        await submitAvatar(formData);
      }
    };

    const usernameForm = document.getElementById('usernameForm');
    if (usernameForm)
    {
      usernameForm.onsubmit = async (e) =>
      {
        e.preventDefault();
        const newUsername = (document.getElementById('newUsername') as HTMLInputElement).value;
        await submitForm('username', dataAuthUser.username, newUsername);
      }
    };

    const emailForm = document.getElementById('emailForm');
    if (emailForm)
    {
      emailForm.onsubmit = async (e) =>
      {
        e.preventDefault();
        const newEmail = (document.getElementById('newEmail') as HTMLInputElement).value;
        const currentEmail = (document.getElementById('currentEmail') as HTMLInputElement).value;
        await submitForm('email', currentEmail, newEmail);
      }
    };

    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm)
    {
      passwordForm.onsubmit = async (e) =>
      {
        e.preventDefault();
        const currentPassword = (document.getElementById('currentPassword') as HTMLInputElement).value;
        const newPassword = (document.getElementById('newPassword') as HTMLInputElement).value;
        await submitForm('password', currentPassword, newPassword);
      }
    };

    //Call api/auth/2FA and init 2FA form.
    const dataAuth2FA = await getDataAuth2FA();
    if (dataAuth2FA && 'message' in dataAuth2FA)
    {
      const message = document.getElementById('message');
      if (!message)
        return console.error('message do not exist');
      message.className = "text-red-600";
      message.textContent = dataAuth2FA.message;
      return;
    }
    if (dataAuth2FA && 'userId' in dataAuth2FA && 'isEnabled' in dataAuth2FA)
    {
      const form2FA = document.getElementById('form2FA');
      if (form2FA)
      {
        const info = document.createElement('p');
        const button = document.createElement('button');
        let   action = "";
        button.type = 'submit';
        if (dataAuth2FA.isEnabled)
        {
          info.textContent = '2FA is currently enabled';
          info.className = "text-white font-bold text-3xl"
          button.textContent = 'Disable';
          button.className = "rounded-lg bg-zinc-700 text-white text-center px-3 py-1";
          action = 'disable';
        }
        else if (!dataAuth2FA.isEnabled)
        {
          info.textContent = '2FA is currently disabled';
          info.className = "text-white font-bold text-3xl"
          button.textContent = 'Enable';
          button.className = "rounded-lg bg-zinc-700 text-white text-center px-3 py-1";
          action = 'enable';
        }
        form2FA.appendChild(info);
        form2FA.appendChild(button);

        form2FA.onsubmit = async (e) =>
        {
          e.preventDefault();
          const input = document.getElementById('input');
          if (!input && !dataAuth2FA.isEnabled)
          {
            const result = await submit2FA(action, '') as Settings2FA | ResponseBackend;
            info.remove();
            button.remove();
            const qrCodeDisplay = document.createElement('img');
            if (result && 'qrCode' in result)
              qrCodeDisplay.src = result.qrCode;
            form2FA.appendChild(qrCodeDisplay);

            const br = document.createElement('br');
            form2FA.appendChild(br);

            const input = document.createElement('input');
            input.type = 'text';
            input.id = 'input';
            input.className = "rounded-lg bg-zinc-700 text-white text-center py-1";
            input.placeholder = 'Your 2FA code';
            input.required = true;
            form2FA.appendChild(input);

            const br2 = document.createElement('br');
            form2FA.appendChild(br2);

            const button2 = document.createElement('button');
            button2.textContent = 'Send';
            button2.className = "rounded-lg bg-zinc-700 text-white text-center px-3 py-1";
            form2FA.appendChild(button2);

            const message = document.getElementById('message');
            if (message)
              message.className = "text-cyan-500";
          }
          else if (!input && dataAuth2FA.isEnabled)
          {
            const result2 = await submit2FA(action, '') as Settings2FA | ResponseBackend;
            if (result2 && 'message' in result2)
            {
              const message = document.getElementById('message');
              if (message && message.classList.contains("text-green-500"))
                window.location.reload();
            }
          }
          else if (input && !dataAuth2FA.isEnabled)
          {
            const code2FA = (document.getElementById('input') as HTMLInputElement).value;
            const result3 = await submit2FA(action, code2FA) as Settings2FA | ResponseBackend;
            if (result3 && 'message' in result3)
            {
              const message = document.getElementById('message');
              if (message && message.classList.contains("text-green-500"))
                window.location.reload();
            }
          }
        };
      }
    }
  }
}
