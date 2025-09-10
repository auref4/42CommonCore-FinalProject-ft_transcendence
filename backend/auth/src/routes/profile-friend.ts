import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';

interface FriendBody
{
  nameFriend: string
  action: string
}

export default async function profileFriendRoute(fastify: FastifyInstance)
{
  fastify.post<{Body: FriendBody}>(`/api/auth/profile/friend`, async (request, reply) =>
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

      const { nameFriend, action } = request.body as FriendBody;

      //Security.
      if (!nameFriend || !action)
        return reply.code(409).send({message: 'Input do not exists'});
      if (nameFriend.length > 64 || action.length > 64)
        return reply.code(409).send({message: 'Error, max length : 64'});

      //Check if nameFriend exists.
      const user = await fastify.db.get('SELECT id FROM users WHERE username = ?', [nameFriend]);
      if (!user)
        return reply.code(401).send({message: 'No player exists with this username'});

      //Check auto add.
      if (decodedToken.id === user.id)
        return reply.code(401).send({message: 'You cannot adding yourself'});

      //Check if relationship already exists.
      const friendship = await fastify.db.get('SELECT userId FROM friendships WHERE userId = ? AND friendId = ?',
          [decodedToken.id, user.id]);

      //Push friend into database or delete him.
      if (action === 'add')
      {
        if (friendship)
          return reply.code(401).send({message: 'This player is already in your friend list'});

        //Create friendship.
        await fastify.db.run('INSERT INTO friendships VALUES (?, ?)', [decodedToken.id, user.id]);
        return reply.code(200).send({message: 'Player successfully added to friends list'});
      }
      else if (action === 'delete')
      {
        if (!friendship)
          return reply.code(401).send({message: 'Player is not in friendlist'})

        //Delete friendship.
        await fastify.db.run('DELETE FROM friendships WHERE userId = ? AND friendId = ?', [decodedToken.id, user.id]);
        return reply.code(200).send({message: 'Player successfully deleted from friends list'});
      }
      else
        return reply.code(401).send({message: 'Error action'});
    }
    catch (error)
    {
      console.error(error);
      return reply.code(401).send(error);
    }
  });
}

