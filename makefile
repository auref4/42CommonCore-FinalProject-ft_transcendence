up:
	docker compose up --build

prod:
	docker compose up --build -d

down:
	docker compose down

re: down up