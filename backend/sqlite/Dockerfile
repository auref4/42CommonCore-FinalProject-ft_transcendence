FROM alpine:3.20

RUN apk add --no-cache sqlite

WORKDIR /data

COPY script.sh /tools/script.sh
COPY init.sql /tools/init.sql

RUN chmod +x /tools/script.sh

ENTRYPOINT ["/tools/script.sh"]
