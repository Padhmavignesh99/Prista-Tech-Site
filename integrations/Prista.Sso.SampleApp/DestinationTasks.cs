using System.Security.Claims;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Prista.Tasks;

namespace Prista.Sso.SampleApp;

public sealed class DestinationTaskAuthorization(DestinationDatabase db) : IPristaTaskAuthorization
{
    public async Task<ClaimsPrincipal> Resolve(PristaTicketIdentity identity, CancellationToken ct)
    {
        var user = await db.Users.SingleOrDefaultAsync(x => x.Issuer == identity.Issuer && x.Subject == identity.UserId, ct);
        if (user is null)
        {
            user = new() { Issuer = identity.Issuer, Subject = identity.UserId, CentralTenantId = identity.TenantId,
                Email = identity.Email, Name = identity.FullName };
            db.Users.Add(user);
        }
        if (user.CentralTenantId != identity.TenantId) throw new UnauthorizedAccessException();
        var membership = await db.Memberships.SingleOrDefaultAsync(x => x.UserId == user.Id &&
            x.SoftwareAppId == identity.SoftwareAppId && x.ContextKey == identity.ContextKey, ct);
        if (membership is null)
        {
            membership = new() { UserId = user.Id, SoftwareAppId = identity.SoftwareAppId, GroupId = identity.GroupId, ContextKey = identity.ContextKey };
            db.Memberships.Add(membership);
        }
        if (!membership.IsActive || membership.GroupId != identity.GroupId) throw new UnauthorizedAccessException();
        await db.SaveChangesAsync(ct);
        return new(new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim("prista_membership", membership.Id.ToString()), new Claim("permission", "notes.read"),
            new Claim("permission", "notes.create") }, "prista-task"));
    }
    public Task<bool> Permitted(ClaimsPrincipal principal, PristaTaskAction action, CancellationToken ct) =>
        Task.FromResult(action.RequiredPermissions.All(p => principal.HasClaim("permission", p)));
}

public sealed class ReadNotesTask(DestinationDatabase db) : IPristaTaskHandler
{
    public PristaTaskAction Action { get; } = new("list_notes", "Read notes in the current app workspace.",
        JsonSerializer.SerializeToElement(new { type = "object", additionalProperties = false }),
        JsonSerializer.SerializeToElement(new { type = "array", items = new { type = "string" } }), ["notes.read"], false);
    public async Task<PristaTaskOutcome> Execute(ClaimsPrincipal principal, Guid executionId, JsonElement input, CancellationToken ct)
    {
        var membership = Guid.Parse(principal.FindFirstValue("prista_membership")!);
        var notes = await db.Notes.Where(x => x.MembershipId == membership).OrderBy(x => x.Id).Select(x => x.Text).ToListAsync(ct);
        return new("completed", "Read the workspace notes.", JsonSerializer.SerializeToElement(notes), true);
    }
}

public sealed class CreateNoteTask(DestinationDatabase db) : IPristaTaskHandler
{
    public PristaTaskAction Action { get; } = new("create_note", "Create a note and independently verify its persisted text.",
        JsonSerializer.SerializeToElement(new { type = "object", properties = new { text = new { type = "string", minLength = 1, maxLength = 2000 } }, required = new[] { "text" }, additionalProperties = false }),
        JsonSerializer.SerializeToElement(new { type = "object", properties = new { id = new { type = "integer" }, text = new { type = "string" } }, required = new[] { "id", "text" } }),
        ["notes.create"], true);
    public async Task<PristaTaskOutcome> Execute(ClaimsPrincipal principal, Guid executionId, JsonElement input, CancellationToken ct)
    {
        var membership = Guid.Parse(principal.FindFirstValue("prista_membership")!);
        var note = new DestinationNote { MembershipId = membership, Text = input.GetProperty("text").GetString()! };
        db.Notes.Add(note);
        await db.SaveChangesAsync(ct);
        var saved = await db.Notes.AsNoTracking().SingleAsync(x => x.Id == note.Id && x.MembershipId == membership, ct);
        return new("completed", "Created and verified the note.", JsonSerializer.SerializeToElement(new { saved.Id, saved.Text }, PristaTaskProtocol.Json), saved.Text == note.Text);
    }
}
