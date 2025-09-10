import * as sqlite3 from "sqlite3";
import { open } from "sqlite";

//Open database.
export async function openDb()
{
  return open(
    {
      filename: "/data/sqlite/database.db",
      driver: sqlite3.Database,
    });
  }
