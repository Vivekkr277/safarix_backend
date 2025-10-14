import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const DriverUnavailability = sequelize.define('driver_unavailabilities', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    driverId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'drivers',
            key: 'driverId'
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
    tableName: 'driver_unavailabilities',
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
});

export default DriverUnavailability;