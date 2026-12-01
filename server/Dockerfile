# syntax=docker/dockerfile:1

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy project files first to cache NuGet restore layer
COPY ["src/TmsApi.Domain/TmsApi.Domain.csproj", "src/TmsApi.Domain/"]
COPY ["src/TmsApi.Application/TmsApi.Application.csproj", "src/TmsApi.Application/"]
COPY ["src/TmsApi.Infrastructure/TmsApi.Infrastructure.csproj", "src/TmsApi.Infrastructure/"]
COPY ["src/TmsApi.Api/TmsApi.Api.csproj", "src/TmsApi.Api/"]

RUN dotnet restore "src/TmsApi.Api/TmsApi.Api.csproj"

# Copy remaining backend source code and publish
COPY src/ src/
RUN dotnet publish "src/TmsApi.Api/TmsApi.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

# Ensure wwwroot exists for IWebHostEnvironment.WebRootPath
RUN mkdir -p /app/wwwroot/uploads

COPY --from=build /app/publish .

ENV ASPNETCORE_ENVIRONMENT=Production
ENV ASPNETCORE_HTTP_PORTS=10000

EXPOSE 10000

ENTRYPOINT ["dotnet", "TmsApi.Api.dll"]
