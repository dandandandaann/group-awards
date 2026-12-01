FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY GroupAwards.Api/ GroupAwards.Api/
RUN dotnet publish GroupAwards.Api -c Release -r linux-x64 --self-contained false -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:9.0
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://0.0.0.0:8080
RUN mkdir -p /data/uploads
ENTRYPOINT ["dotnet", "GroupAwards.Api.dll"]
