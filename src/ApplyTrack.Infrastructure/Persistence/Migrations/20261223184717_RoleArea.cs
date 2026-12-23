using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ApplyTrack.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class RoleArea : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "RoleArea",
                table: "JobApplications",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Other");

            // Sorts the applications that are already there by their job title, with the words of RoleAreas as they were
            // on the day of this migration. Nothing else in the rows changes, also not the time of the last change.
            // It runs through EXEC, because SQL Server reads a script before the new column exists.
            migrationBuilder.Sql("""
                EXEC(N'UPDATE a SET RoleArea = CASE
                    WHEN r.Words LIKE N''% business%'' OR r.Words LIKE N''% sales%'' THEN N''BusinessSales''
                    WHEN r.Words LIKE N''% ai %'' OR r.Words LIKE N''% ml %'' OR r.Words LIKE N''% llm%'' OR r.Words LIKE N''% artificial intelligence%'' OR r.Words LIKE N''% machine learning%'' OR r.Words LIKE N''% deep learning%'' OR r.Words LIKE N''% data scien%'' OR r.Words LIKE N''% data analy%'' OR r.Words LIKE N''% data engineer%'' THEN N''AiData''
                    WHEN r.Words LIKE N''% marketing%'' OR r.Words LIKE N''% social media%'' OR r.Words LIKE N''% content%'' OR r.Words LIKE N''% seo %'' OR r.Words LIKE N''% brand%'' THEN N''Marketing''
                    WHEN r.Words LIKE N''% hr %'' OR r.Words LIKE N''% human resource%'' OR r.Words LIKE N''% talent%'' OR r.Words LIKE N''% recruit%'' THEN N''HumanResources''
                    WHEN r.Words LIKE N''% software%'' OR r.Words LIKE N''% developer%'' OR r.Words LIKE N''% programmer%'' OR r.Words LIKE N''% frontend%'' OR r.Words LIKE N''% front end%'' OR r.Words LIKE N''% backend%'' OR r.Words LIKE N''% back end%'' OR r.Words LIKE N''% full stack%'' OR r.Words LIKE N''% fullstack%'' OR r.Words LIKE N''% database%'' OR r.Words LIKE N''% devops%'' OR r.Words LIKE N''% web %'' OR r.Words LIKE N''% mobile app%'' OR r.Words LIKE N''% android%'' OR r.Words LIKE N''% ios %'' OR r.Words LIKE N''% qa %'' OR r.Words LIKE N''% sqa %'' THEN N''Software''
                    WHEN r.Words LIKE N''% it %'' OR r.Words LIKE N''% cyber%'' OR r.Words LIKE N''% security%'' OR r.Words LIKE N''% network%'' OR r.Words LIKE N''% system admin%'' OR r.Words LIKE N''% system engineer%'' OR r.Words LIKE N''% support engineer%'' THEN N''ItSecurity''
                    WHEN r.Words LIKE N''% design%'' OR r.Words LIKE N''% graphic%'' OR r.Words LIKE N''% visualizer%'' OR r.Words LIKE N''% video editor%'' OR r.Words LIKE N''% ui %'' OR r.Words LIKE N''% ux %'' THEN N''Design''
                    WHEN r.Words LIKE N''% account%'' OR r.Words LIKE N''% financ%'' OR r.Words LIKE N''% audit%'' OR r.Words LIKE N''% tax %'' THEN N''Finance''
                    WHEN r.Words LIKE N''% operation%'' OR r.Words LIKE N''% admin%'' OR r.Words LIKE N''% supply chain%'' OR r.Words LIKE N''% customer%'' THEN N''Operations''
                    ELSE N''Other'' END
                FROM JobApplications a
                CROSS APPLY (SELECT N'' '' + LOWER(TRANSLATE(a.Role, N''.,-/()&+#:;'', N''           '')) + N'' '' AS Words) r;');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "RoleArea",
                table: "JobApplications");
        }
    }
}
