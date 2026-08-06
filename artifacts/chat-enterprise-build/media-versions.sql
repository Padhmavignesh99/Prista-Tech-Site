BEGIN TRANSACTION;
GO

DROP INDEX [IX_WorkspaceChatMessages_OrganizationGroupId] ON [WorkspaceChatMessages];
GO

ALTER TABLE [WorkspaceChatMessages] ADD [AlbumId] uniqueidentifier NULL;
GO

ALTER TABLE [WorkspaceChatMessages] ADD [FileThreadId] uniqueidentifier NULL;
GO

ALTER TABLE [WorkspaceChatMessages] ADD [FileVersion] int NOT NULL DEFAULT 1;
GO

ALTER TABLE [WorkspaceChatMessages] ADD [PreviousVersionMessageId] bigint NULL;
GO

UPDATE WorkspaceChatMessages SET FileThreadId = NEWID(), FileVersion = 1 WHERE AttachmentUrl IS NOT NULL AND FileThreadId IS NULL;
GO

CREATE INDEX [IX_WorkspaceChatMessages_OrganizationGroupId_FileThreadId_FileVersion] ON [WorkspaceChatMessages] ([OrganizationGroupId], [FileThreadId], [FileVersion]);
GO

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions', N'8.0.20');
GO

COMMIT;
GO

