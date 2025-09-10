import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';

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

export default async function apiAuthUserRoute(fastify: FastifyInstance)
{
  fastify.get<{ Querystring: { idRequest?: string }; Reply: DataAuthUser | ErrorDataAuthUser}>('/api/auth/user', async (request, reply) =>
  {
    try
    {
      //Check the cookie.
      const jwtPass = process.env.JWT_PASS;
      if (!jwtPass)
        throw new Error('JWT_PASS do not exists');
      const token = request.cookies.token;
      if (!token)
        return reply.code(401).send({message: 'Unauthorized: No token'});

      const { idRequest } = request.query;

      //Read cookie content retriever datas in database.
      const decodedToken = jwt.verify(token, jwtPass) as {id: string};

      let id : string;
      if (idRequest)
        id = idRequest;
      else
        id = decodedToken.id;

      const user = await fastify.db.get(
          'SELECT id, username, email, avatar, win, lose FROM users WHERE id = ?', [id]);
      if (!user)
        return reply.code(401).send({message: 'Database error'});

      //Hide the email and return informations.
      let emailHide: string = user.email[0];
      for (let i = 1; i < user.email.length; i++)
      {
        if (user.email[i] === '@' || user.email[i] === '.')
        {
          emailHide += user.email[i];
          i++;
          emailHide += user.email[i];
        }
        else
          emailHide += "*";
      }
      return reply.code(200).send
        ({id: user.id, username: user.username, email: emailHide, avatar: user.avatar, win: user.win, lose: user.lose});
    }
    catch(error)
    {
      console.error(error);
      return reply.code(401).send({message: 'Catch called'});
    }
  });
}
