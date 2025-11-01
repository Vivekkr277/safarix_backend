import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const Guide = sequelize.define(
  "guides",
  {
    guideId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },

    // Role can stay
    role: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "guide",
    },

    // From CareerGuide
    fullName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    gender: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    emailAddress: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    chargesPerDay: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: "300",
    },

    // Keep password
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    phoneNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    address: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    state: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    country: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    // CareerGuide fields
    professionalSummary: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    workExperience: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    certifications: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    languageProficiency: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    education: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    typesOfTours: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    otherTourType: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    destinationsGuided: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    groupSizesManaged: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    historyCultureRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    navigationRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    communicationRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    problemSolvingRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    availability: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    preferredLocations: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    reference1: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    reference2: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    additionalInfo: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    // From CareerGuide
    idProofType: {
      type: DataTypes.ENUM("Aadhar Card", "PAN Card"),
      allowNull: true,
    },
    idProofNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    // Profile and status
    profileImage: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
    },
    status: {
      type: DataTypes.ENUM("Pending", "Approved", "Rejected"),
      defaultValue: "Pending",
      allowNull: false,
    },

    // From original Guide model
    canDrive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    driverLicense: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    leavestatus: {
      type: DataTypes.ENUM("Present", "Absent"),
      allowNull: false,
      defaultValue: "Present",
    },
  },
  {
    tableName: "guides",
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
  }
);

export default Guide;
