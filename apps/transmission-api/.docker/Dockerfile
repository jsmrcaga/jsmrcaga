ARG BASE_IMAGE=node:26.15.1-alpine3.25
ARG TRANSMISSION_IMAGE=transmission-linux

FROM $BASE_IMAGE AS transmission-linux

RUN echo "Install & configure transmission" && \
	apk update && \
	apk add --no-cache \
		transmission-remote==4.1.5-r0 \
		transmission-daemon==4.1.5-r0 \
		transmission-extra==4.1.5-r0 \
		transmission-cli==4.1.5-r0

COPY ./system/transmission /etc/transmission

RUN echo "Install & config supervisor" && \
	apk add --no-cache \
		supervisor==4.3.0-r1

COPY ./system/supervisord.conf /etc/supervisor/supervisord.conf
COPY ./system/services /etc/supervisor/services

RUN echo "Cache cleanup" && \
	apk cache clean && \
	apk cache purge


FROM $TRANSMISSION_IMAGE
# Install server
WORKDIR /app

COPY --from=monorepo ./package-lock.json /app
COPY ./package.json /app

RUN npm ci

COPY ./ /app

# Run Supervisor
CMD ["supervisord", "--nodaemon", "-c", "/etc/supervisor/supervisord.conf"]
