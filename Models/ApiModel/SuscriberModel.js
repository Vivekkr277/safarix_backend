import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js"


const Suscriber = sequelize.define('usersubscribtion', {
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    }
}, {
    tableName: 'usersubscribtion'
});

export default Suscriber;