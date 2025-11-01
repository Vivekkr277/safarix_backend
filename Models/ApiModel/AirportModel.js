    import { DataTypes } from "sequelize";
    import sequelize from "../../DB_Connection/MySql_Connnet.js";

    const AirportModel = sequelize.define(
    "Airport",
    {
        airport_name: {
        type: DataTypes.STRING,
        allowNull: true, // ab null allowed hai
        },
        airport_code: {
        type: DataTypes.STRING,
        allowNull: false,
        },
        city_name: {
        type: DataTypes.STRING,
        allowNull: false,
        },
        city_code: {
        type: DataTypes.STRING,
        allowNull: false,
        },
        country_code: {
        type: DataTypes.STRING,
        allowNull: false,
        },
        country_name: {
        type: DataTypes.STRING,
        allowNull: false,
        },
    },
    {
        tableName: "airports",
        timestamps: false,
    }
    );

    export default AirportModel;
