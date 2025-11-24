import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const GuideBooking = sequelize.define(
    "guide_bookings",
    {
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


        BookingStatus: {
            type: DataTypes.STRING(50),
            allowNull: false,
            defaultValue: "booked",
        },


        BookingStartDate: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        BookingEndDate: {
            type: DataTypes.DATE,
            allowNull: false,
        },
    },
    {
        tableName: "guide_bookings",
        timestamps: true,
        createdAt: "createdAt",
        updatedAt: "updatedAt",
    }
);

export default GuideBooking;
