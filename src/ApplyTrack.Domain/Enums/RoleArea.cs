namespace ApplyTrack.Domain.Enums;

/// <summary>What kind of work a job is. The user can filter by it.</summary>
public enum RoleArea
{
    /// <summary>Building software, databases and testing.</summary>
    Software,

    /// <summary>Artificial intelligence, machine learning and data.</summary>
    AiData,

    /// <summary>IT support, networks and security.</summary>
    ItSecurity,

    /// <summary>Business development and sales.</summary>
    BusinessSales,

    /// <summary>Marketing, content and social media.</summary>
    Marketing,

    /// <summary>Graphic, product and video design.</summary>
    Design,

    /// <summary>Human resources and recruiting.</summary>
    HumanResources,

    /// <summary>Accounts, finance and audit.</summary>
    Finance,

    /// <summary>Operations, administration and customer care.</summary>
    Operations,

    /// <summary>Anything else.</summary>
    Other
}
