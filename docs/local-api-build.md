# Rebuilding the local API

Windows locks loaded .NET assemblies. An API running from `API/bin/Debug/net10.0`
holds its copied `API.Application.dll` and `API.Infrastructure.dll` open. Stop
that API before building into the same folder. Increasing MSBuild's copy retry
count or deleting `bin` while the API is running does not release the lock.

From the repository root, run:

```powershell
.\tools\rebuild-api.ps1
```

This stops this checkout's API in the selected configuration, waits for it to
exit, and builds `E-Commerence.sln` in its normal output folders. It does not
restart the API. Use `-Configuration Release` for a release build.

If Visual Studio is debugging the API, use **Stop Debugging** before **Build**
or **Rebuild**. Stop `dotnet watch` first if it is managing the API; otherwise
it can launch the process again while a separate build is running.

Start the API again with Visual Studio or:

```powershell
dotnet run --project API/API.csproj --launch-profile http
```

If startup reports that ports `5200` and `5300` are already in use, check
whether an API instance is already running:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 5200,5300 |
    Select-Object LocalAddress,LocalPort,OwningProcess
Get-Process -Id <OwningProcess>
```

Port `5200` serves the API and port `5300` serves its Harness gateway. When
both belong to the same API process, use that instance or stop it before
starting another. For an instance launched by Visual Studio, use **Stop
Debugging** there, then start the API once from your preferred launcher.

Infrastructure services intentionally keep the `API.Services` namespace used
by the application. `API.Infrastructure/Services/.editorconfig` disables folder
namespace matching for that directory in Roslyn and ReSharper/Rider; other
diagnostics and directories retain their existing settings.
