# ============================================================
# NavX Arena — Multi-stage Docker Build
# Result: single container with .NET 10 + Python 3 + React UI
# No Python or Node installation needed on the host machine.
# ============================================================

# ── Stage 1: Build the React frontend ────────────────────────
FROM node:22-alpine AS frontend-builder

WORKDIR /frontend
COPY src/frontend/package*.json ./
RUN npm ci --silent

COPY src/frontend/ ./
RUN npm run build
# Output: /frontend/dist/

# ── Stage 2: Build the .NET backend ──────────────────────────
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend-builder

WORKDIR /build

# Restore dependencies first (layer cache)
COPY NavX.slnx ./
COPY src/backend/ ./src/backend/

RUN dotnet restore src/backend/NavX.Api/NavX.Api.csproj

# Publish release build
RUN dotnet publish src/backend/NavX.Api/NavX.Api.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

# ── Stage 3: Runtime image ───────────────────────────────────
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime

WORKDIR /app

# Copy the published .NET app (includes native C# Algorithm Engine)
COPY --from=backend-builder /app/publish ./

# Copy the React build into wwwroot so .NET serves it as static files
COPY --from=frontend-builder /frontend/dist ./wwwroot/

# ── Environment ──────────────────────────────────────────────
ENV ASPNETCORE_URLS=http://+:5000
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 5000

ENTRYPOINT ["dotnet", "NavX.Api.dll"]
