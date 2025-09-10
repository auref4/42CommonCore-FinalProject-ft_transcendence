import { FastifyInstance } from 'fastify';
import { MultipartFile } from '@fastify/multipart';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

export default async function settingsAvatarRoute(fastify: FastifyInstance)
{
  fastify.patch(`/api/auth/settings/avatar`, async (request, reply) =>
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

      //Download new avatar.
      const file = await request.file() as MultipartFile;
      if (!file)
        reply.code(401).send({message: 'No file uploaded'});

      //Security.
      const buffer = await file.toBuffer(); //Put file in buffer to check size.
      if (buffer.length > 2 * 1024 * 1024) //2MB max.
        return reply.code(401).send({message: 'The maximum image size allowed is 2MB'});
      if (file.mimetype != 'image/jpeg' && file.mimetype != 'image/png') //Check MIME type.
        return reply.code(401).send({message: 'Only JPEG and PNG are alowed'});

      //Replaces the image name with unique id and join id with mimetype.
      let uuid = uuidv4(); //Replaces the image name with unique id.
      let type = "";
      if (file.mimetype === 'image/jpeg')
          type = '.jpg';
      else
          type = '.png';
      uuid += type;
      file.filename = uuid;

      //Replaces the old avatar with the new one.
      const uploadPath = path.join(__dirname, '../../../data/avatar/', file.filename); //Set path to upload new avatar.
      const routeNewAvatar = path.join('avatar/', file.filename); //Set routeAvatar to update user avatar.
      await fs.promises.writeFile(uploadPath, buffer); //Upload the file to the upload path.
      const result = await fastify.db.run('UPDATE users SET avatar = ? WHERE id = ?', [routeNewAvatar, decodedToken.id]);
      if (result.changes === 0)
        reply.code(401).send({message: 'Error database'});
      reply.code(200).send({message: 'Avatar Updated'});
    }
    catch (error)
    {
      console.error(error);
      if ((error as any).code === 'FST_REQ_FILE_TOO_LARGE') 
        return reply.code(401).send({message: 'The maximum image size allowed is 2MB'})
      else
        return reply.code(401).send({message: 'An error has occured.'});
    }
  });
}
