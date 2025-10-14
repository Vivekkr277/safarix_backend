import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const GuideUnavailability = sequelize.define('guide_unavailabilities', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    guideId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'guides',
            key: 'guideId'
        }
    },
    startDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
    },
      endDate: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
    reason: {
        type: DataTypes.STRING(255),
        allowNull: true,
    }
}, {
    tableName: 'GUIDE_UNAVAILABILITIES',
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
});

export default GuideUnavailability;