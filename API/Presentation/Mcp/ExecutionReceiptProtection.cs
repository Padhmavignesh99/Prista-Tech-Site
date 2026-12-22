using API.Models;
using Microsoft.AspNetCore.DataProtection;

namespace API.Presentation.Mcp;

// Encrypt the serialized payload only. EF still compares the original stored bytes
// for optimistic concurrency when a poll races the completion of a write.
public sealed class ExecutionReceiptProtection(IDataProtectionProvider provider)
{
    public const string Prefix = "dp1:";

    private IDataProtector For(ApplicationActionExecution row) =>
        provider.CreateProtector("Prista.ExecutionReceipt.v1",
            FormattableString.Invariant($"{row.TenantId}:{row.UserId}:{row.ExecutionId:N}"),
            row.ActionName, row.InputHash);

    public string Seal(ApplicationActionExecution row, string json) => Prefix + For(row).Protect(json);

    // Legacy rows were serialized JSON. The offline protection command upgrades them in batches.
    public string Read(ApplicationActionExecution row) => row.ResultJson.StartsWith(Prefix, StringComparison.Ordinal)
        ? For(row).Unprotect(row.ResultJson[Prefix.Length..])
        : row.ResultJson;
}
