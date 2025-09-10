import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';
import { onlineUsers } from './api-connection-status';

interface Friend
{
  id: string
  username: string
  status: string
}

interface DataAuthFriend
{
  friendNames: Friend[]
}

interface ErrorDataAuthFriend
{
  message: string
}

export default async function apiAuthFriendRoute(fastify: FastifyInstance)
{
  fastify.get<{Reply: DataAuthFriend | ErrorDataAuthFriend}>('/api/auth/friend', async (request, reply) =>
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
      const decodedToken = jwt.verify(token, jwtPass) as {id: string};

      //Select all friendIds/friendNames and return its.
      const friendships = await fastify.db.all('SELECT friendId FROM friendships WHERE userId = ?', [decodedToken.id]);
      if (!friendships)
        return reply.code(401).send({message: 'Database error'});
      const friendIds = friendships.map(row => row.friendId); //Put all friendIds in array.

      //Set the good number of querys for SQL request.
      let querys: string = "";
      for (let i = 0; i < friendIds.length; i++)
      {
        if (i > 0)
          querys += ','
        querys += '?';
      }
      const friendIdsNames = await fastify.db.all(`SELECT id, username FROM users WHERE id IN (${querys})`, friendIds); //use `` back to inject querys.
      if (!friendIdsNames)
        return reply.code(401).send({message: 'No friends found'})

      //Add status in addition to userId and username.
      const friendDatas = friendIdsNames.map(friend =>
      ({
        id: friend.id,
        username: friend.username,
        status: onlineUsers.has(friend.id) ? 'online' : 'offline'
      }));
      return reply.code(200).send({friendNames: friendDatas});
    }
    catch (error)
    {
      console.error(error);
      return reply.code(401).send({message: 'Catch called'});
    }
  });
}
